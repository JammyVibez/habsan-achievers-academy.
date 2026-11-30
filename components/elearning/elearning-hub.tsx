'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { format, formatDistanceToNow } from 'date-fns';
import { BookOpen, CalendarClock, Download, ExternalLink, FileText, PlayCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type Course = { subject: string; classLevel: string; teacher: string };
type Resource = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  url: string;
  classLevel: string | null;
  subject: string | null;
  createdAt: string;
};
type Assignment = {
  id: string;
  title: string;
  instructions: string;
  classLevel: string | null;
  subject: string | null;
  dueDate: string;
};

export function ElearningHub() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/elearning')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSignedIn(Boolean(data.signedIn));
        setCourses(Array.isArray(data.courses) ? data.courses : []);
        setResources(Array.isArray(data.resources) ? data.resources : []);
        setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
      })
      .catch(() => undefined)
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const upcoming = useMemo(
    () => assignments.slice().sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    [assignments],
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-5">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold-deep">Learning</p>
        <h1 className="mt-1.5 font-heading text-[26px] font-semibold leading-tight tracking-tight text-forest sm:text-[30px]">
          E-learning
        </h1>
        <p className="mt-1.5 max-w-2xl text-[13px] text-muted-foreground">
          Study material, class assignments and the teachers attached to each subject.
        </p>
      </div>

      {!signedIn && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/40 bg-cream px-4 py-3">
          <p className="text-[13px] text-forest">
            Sign in to see the material and assignments for your own class.
          </p>
          <Button asChild size="sm" className="bg-forest text-white hover:bg-forest-soft">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      )}

      {signedIn && courses.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-[17px] font-semibold text-forest">Your subjects</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <div key={`${course.subject}-${course.classLevel}`} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-heading text-[15px] font-semibold text-forest">{course.subject}</p>
                  <Badge variant="outline" className="border-gold/40 bg-cream text-[10px] uppercase tracking-[0.12em] text-forest">
                    {course.classLevel}
                  </Badge>
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">Taught by {course.teacher}</p>
                <Button asChild variant="ghost" size="sm" className="mt-2 h-7 px-2 text-[12px] text-forest">
                  <Link href="/student/chat">Message teacher</Link>
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 font-heading text-[16px] text-forest">
              <BookOpen className="h-4 w-4 text-gold-deep" strokeWidth={1.7} aria-hidden="true" /> Study material
            </CardTitle>
            <CardDescription>Notes, past questions and recorded lessons published by the school.</CardDescription>
          </CardHeader>
          {loading ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">Loading material…</p>
          ) : resources.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
              No material has been published yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {resources.map((resource) => (
                <li key={resource.id} className="flex items-start gap-3 px-4 py-3">
                  {resource.type === 'video' ? (
                    <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  ) : (
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-forest">{resource.title}</p>
                    <p className="text-[11.5px] text-muted-foreground">
                      {[resource.subject, resource.classLevel ?? 'All classes', formatDistanceToNow(new Date(resource.createdAt), { addSuffix: true })]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {resource.description && (
                      <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">{resource.description}</p>
                    )}
                  </div>
                  <Button asChild variant="outline" size="sm" className="h-7 shrink-0 px-2">
                    <a href={resource.url} target="_blank" rel="noopener noreferrer">
                      {resource.type === 'video' ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                      <span className="sr-only">Open {resource.title}</span>
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 font-heading text-[16px] text-forest">
              <CalendarClock className="h-4 w-4 text-gold-deep" strokeWidth={1.7} aria-hidden="true" /> Assignments
            </CardTitle>
            <CardDescription>Work set for your class, soonest due first.</CardDescription>
          </CardHeader>
          {!signedIn ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">Sign in to see your assignments.</p>
          ) : upcoming.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No assignments have been set.</p>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.map((assignment) => {
                const due = new Date(assignment.dueDate);
                const overdue = due.getTime() < Date.now();
                return (
                  <li key={assignment.id} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-forest">{assignment.title}</p>
                        <p className="text-[11.5px] text-muted-foreground">
                          {[assignment.subject, assignment.classLevel ?? 'All classes'].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          overdue
                            ? 'shrink-0 border-destructive/30 bg-destructive/5 text-[10px] text-destructive'
                            : 'shrink-0 border-gold/40 bg-cream text-[10px] text-forest'
                        }
                      >
                        {overdue ? 'Due ' : 'Due '}
                        {format(due, 'd MMM')}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[12px] text-muted-foreground">{assignment.instructions}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
