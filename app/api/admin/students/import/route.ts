import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { requireAdminFromRequest } from '@/lib/require-admin-api';
import { getClassCatalog } from '@/lib/class-catalog';
import { createStudentAccount, prepareStudentCredentials, StudentInputError } from '@/lib/student-service';
import { nextAdmissionSequence } from '@/lib/sequences';
import {
  databaseSchemaMessage,
  databaseUnavailableMessage,
  isPrismaConnectionError,
  isPrismaMissingTable,
} from '@/lib/prisma-errors';
import type { StudentCreationData } from '@/lib/student-utils';
import { requestAuditMetadata, writeAdminAudit } from '@/lib/admin-audit';

export const dynamic = 'force-dynamic';

/** Turn a database failure into something the reviewer can act on instead of a bare 500. */
function failureResponse(error: unknown) {
  console.error('Student import error:', error);
  const message = error instanceof Error ? error.message : '';
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : '';

  if (code === 'P2028' || /transaction (already closed|timed out)|timed out/i.test(message)) {
    return NextResponse.json(
      { error: 'The import took too long and was rolled back, so no students were saved. Import fewer rows at a time, for example 25, and try again.' },
      { status: 409 },
    );
  }
  if (code === 'P2002') {
    return NextResponse.json(
      { error: 'An email address or admission number in this batch already exists, so no students were saved. Another import may have run at the same time; refresh the student list and retry.' },
      { status: 409 },
    );
  }
  if (code === 'P2003') {
    return NextResponse.json(
      { error: 'A linked record is missing, so no students were saved. Check that the classes and your admin account still exist, then retry.' },
      { status: 409 },
    );
  }
  if (message.includes('EMAXCONNSESSION') || /max clients reached|too many clients/i.test(message)) {
    return NextResponse.json(
      { error: 'The database connection pool is full right now, so no students were saved. Retry in a moment.' },
      { status: 503 },
    );
  }
  if (isPrismaMissingTable(error)) {
    return NextResponse.json({ error: databaseSchemaMessage() }, { status: 503 });
  }
  if (isPrismaConnectionError(error)) {
    return NextResponse.json({ error: databaseUnavailableMessage() }, { status: 503 });
  }
  return NextResponse.json(
    { error: 'Import failed; no rows were saved. Nothing was written; please retry.' },
    { status: 500 },
  );
}

function validateRow(row: unknown, classes: string[], index: number) {
  const errors: string[] = [];
  const value = row && typeof row === 'object' ? row as Record<string, unknown> : {};
  const text = (key: string) => typeof value[key] === 'string' ? (value[key] as string).trim() : '';
  const parsed: StudentCreationData = {
    firstName: text('firstName'), lastName: text('lastName'), dateOfBirth: text('dateOfBirth'),
    classAssigned: text('classAssigned'), parentGuardianName: text('parentGuardianName'),
    parentPhone: text('parentPhone'), parentEmail: text('parentEmail'), address: text('address'),
    medicalInfo: text('medicalInfo'), gender: text('gender') === 'Female' ? 'Female' : 'Male',
  };
  if (!parsed.firstName) errors.push('First name is required');
  if (!parsed.lastName) errors.push('Last name is required');
  if (!parsed.dateOfBirth || Number.isNaN(Date.parse(parsed.dateOfBirth)) || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.dateOfBirth)) errors.push('Date of birth must use YYYY-MM-DD');
  else if (new Date(`${parsed.dateOfBirth}T00:00:00`) > new Date()) errors.push('Date of birth cannot be in the future');
  if (!parsed.classAssigned || !classes.includes(parsed.classAssigned)) errors.push('Class must match a class in the catalogue');
  if (!parsed.parentPhone) errors.push('Parent phone is required');
  if (!parsed.parentEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.parentEmail)) errors.push('A valid parent email is required');
  if (text('gender') && !['Male', 'Female'].includes(text('gender'))) errors.push('Gender must be Male or Female');
  return { row: index + 2, data: parsed, errors };
}

export async function GET(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;
  const csv = 'firstName,lastName,dateOfBirth,classAssigned,parentGuardianName,parentPhone,parentEmail,gender,address,medicalInfo\n';
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="student-import-template.csv"' } });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminFromRequest(request);
  if (!admin.ok) return admin.response;
  let body: { mode?: string; rows?: unknown[] };
  try {
    if (request.headers.get('content-type')?.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File)) return NextResponse.json({ error: 'An Excel workbook is required.' }, { status: 400 });
      if (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith('.xlsx')) return NextResponse.json({ error: 'Upload an .xlsx file up to 5 MB.' }, { status: 400 });
      const workbook = new ExcelJS.Workbook();
      // ExcelJS and this app resolve different Node Buffer declarations; the runtime value is a Node Buffer.
      const workbookBuffer = Buffer.from(await file.arrayBuffer()) as unknown as Parameters<typeof workbook.xlsx.load>[0];
      await workbook.xlsx.load(workbookBuffer);
      const sheet = workbook.worksheets[0];
      if (!sheet || sheet.actualRowCount > 101 || sheet.actualColumnCount > 20) return NextResponse.json({ error: 'Workbook must have one sheet with at most 100 data rows and 20 columns.' }, { status: 400 });
      const fieldAliases: Record<string, string> = {
        firstname: 'firstName', 'first name': 'firstName', lastname: 'lastName', 'last name': 'lastName',
        dateofbirth: 'dateOfBirth', 'date of birth': 'dateOfBirth', dob: 'dateOfBirth', classassigned: 'classAssigned', class: 'classAssigned',
        parentguardianname: 'parentGuardianName', 'parent / guardian name': 'parentGuardianName', 'parent name': 'parentGuardianName',
        parentphone: 'parentPhone', 'parent phone': 'parentPhone', phone: 'parentPhone', parentemail: 'parentEmail', 'parent email': 'parentEmail', email: 'parentEmail',
        gender: 'gender', address: 'address', medicalinfo: 'medicalInfo', 'medical information': 'medicalInfo',
      };
      const headers: string[] = [];
      for (let column = 1; column <= sheet.actualColumnCount; column += 1) {
        const value: unknown = sheet.getCell(1, column).value;
        const header = typeof value === 'string' ? value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ') : '';
        headers.push(fieldAliases[header] ?? '');
      }
      if (headers.filter(Boolean).length < 6) return NextResponse.json({ error: 'Workbook headers do not match the student import template.' }, { status: 400 });
      const rows: Record<string, string>[] = [];
      for (let rowNumber = 2; rowNumber <= sheet.actualRowCount; rowNumber += 1) {
        const values: unknown[] = [];
        for (let column = 1; column <= sheet.actualColumnCount; column += 1) values.push(sheet.getCell(rowNumber, column).value);
        if (!values.some((value) => value !== null && value !== undefined && String(value).trim())) continue;
        const row: Record<string, string> = {};
        headers.forEach((header, index) => {
          const value = values[index];
          if (value && typeof value === 'object' && !(value instanceof Date)) throw new Error(`Formula or rich cell values are not allowed (row ${rowNumber}).`);
          row[header] = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? '').trim();
        });
        rows.push(row);
      }
      body = { mode: String(form.get('mode') ?? ''), rows };
    } else {
      body = await request.json();
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid import file or JSON body' }, { status: 400 });
  }
  if (!Array.isArray(body.rows) || body.rows.length < 1 || body.rows.length > 100) {
    return NextResponse.json({ error: 'Provide between 1 and 100 student rows.' }, { status: 400 });
  }
  if (!['preview', 'import'].includes(body.mode ?? '')) return NextResponse.json({ error: 'Invalid import mode.' }, { status: 400 });
  const classes = await getClassCatalog();
  const validated = body.rows.map((row, index) => validateRow(row, classes, index));
  const invalidRows = validated.filter((entry) => entry.errors.length > 0).map(({ row, errors }) => ({ row, errors }));
  if (body.mode === 'preview') return NextResponse.json({ total: validated.length, valid: validated.length - invalidRows.length, invalidRows, rows: validated.map((entry) => entry.data) });
  if (invalidRows.length) return NextResponse.json({ error: 'Correct all invalid rows before importing.', invalidRows }, { status: 422 });

  const metadata = requestAuditMetadata(request);
  try {
    // Admission numbers and password hashes are prepared before the transaction opens:
    // bcrypt hashing and a full admission scan per row used to run inside the
    // transaction, so a large batch could hit the timeout and be rolled back.
    const year = new Date().getFullYear();
    const firstSequence = await nextAdmissionSequence(year);
    const prepared = await Promise.all(
      validated.map((_, index) => prepareStudentCredentials(year, firstSequence + index)),
    );
    const created = await prisma.$transaction(
      async (tx) => {
        const results = [];
        for (const [index, entry] of validated.entries()) {
          results.push(await createStudentAccount(entry.data, tx, prepared[index]));
        }
        await writeAdminAudit(tx, {
          userId: admin.userId, action: 'student.bulk_import', entityType: 'student_batch',
          newValues: { count: results.length, admissionNumbers: results.map((result) => result.admissionNumber) }, ...metadata,
        });
        return results;
      },
      { maxWait: 15_000, timeout: 60_000 },
    );
    return NextResponse.json({ success: true, imported: created.length, students: created.map(({ admissionNumber, email, defaultPassword }) => ({ admissionNumber, email, defaultPassword })) }, { status: 201 });
  } catch (error) {
    if (error instanceof StudentInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    return failureResponse(error);
  }
}
