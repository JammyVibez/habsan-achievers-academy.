import { SITE_CONTENT_KEYS } from '@/lib/site-content-keys';

export type HeroSlide = { title: string; subtitle: string; image: string };

export type CoreValueItem = { title: string; description: string };
export type AdmissionFeeItem = { level: string; amount: string };

export type PublicSiteContent = {
  [SITE_CONTENT_KEYS.hero]: { slides: HeroSlide[] };
  [SITE_CONTENT_KEYS.principal]: {
    image: string;
    heading: string;
    paragraphs: string[];
    signatureName: string;
    signatureTitle: string;
  };
  [SITE_CONTENT_KEYS.about]: {
    title: string;
    content: string;
    mission: string;
    vision: string;
  };
  [SITE_CONTENT_KEYS.contact]: {
    address: string;
    phone: string;
    email: string;
    office_hours: string;
  };
  [SITE_CONTENT_KEYS.coreValues]: {
    sectionTitle: string;
    items: CoreValueItem[];
  };
  [SITE_CONTENT_KEYS.admissions]: {
    fees: AdmissionFeeItem[];
    feesNote: string;
    importantDates: string[];
    admissionsOffice: string[];
  };
  [SITE_CONTENT_KEYS.idCard]: {
    schoolName: string;
    schoolAddress: string;
    schoolPhone: string;
    schoolEmail: string;
    cardTitle: string;
    logoText: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    footerText: string;
  };
  [SITE_CONTENT_KEYS.systemSettings]: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    resultNotifications: boolean;
    admissionNotifications: boolean;
    twoFactorAuth: boolean;
    sessionTimeout: boolean;
    sessionDurationMinutes: number;
    auditLogging: boolean;
  };
};

export function getDefaultPublicSiteContent(): PublicSiteContent {
  return {
    [SITE_CONTENT_KEYS.hero]: {
      slides: [
        {
          title: 'Shaping Minds. Building Futures.',
          subtitle:
            'At Habsan Achievers Academy we nurture knowledge, character, confidence and excellence — preparing every learner to thrive in a changing world.',
          image: '/nigerian-school-children-learning-happily.jpg',
        },
        {
          title: 'Quality Education. Lasting Values.',
          subtitle:
            'From Pre-Nursery to Senior Secondary, our curriculum builds strong foundations and the discipline to go further.',
          image: '/nigerian-students-in-classroom-learning.jpg',
        },
        {
          title: 'A Community. A Purpose.',
          subtitle:
            'Join a school community where every learner is known by name and encouraged to discover their own potential.',
          image: '/school-cultural-day-celebration-nigeria.jpg',
        },
      ],
    },
    [SITE_CONTENT_KEYS.principal]: {
      image: '/professional-nigerian-school-principal-in-office.jpg',
      heading: 'Message from the Principal',
      paragraphs: [
        'Welcome to HABSAN ACHIEVERS ACADEMY, where we are committed to providing quality education that nurtures the whole child. Our dedicated staff and modern facilities create an environment where students can thrive academically, socially, and morally.',
        'We believe that every child has unique potential, and our mission is to help them discover and develop their talents. Through our comprehensive curriculum and character development programs, we prepare students not just for examinations, but for life.',
        'I invite you to join our community of learners and experience the HABSAN difference.',
      ],
      signatureName: 'Dr. Ibrahim Hassan',
      signatureTitle: 'Principal, HABSAN ACHIEVERS ACADEMY',
    },
    [SITE_CONTENT_KEYS.about]: {
      title: 'About HABSAN ACHIEVERS ACADEMY',
      content:
        'HABSAN ACHIEVERS ACADEMY (H.A.A) is a leading educational institution committed to academic excellence and character development. We offer comprehensive education from Pre-Nursery through Secondary School (SS3), following the Nigerian curriculum with modern teaching methodologies.',
      mission:
        'To provide quality education that develops the intellectual, physical, social, and moral capacities of our students.',
      vision:
        'To be the leading educational institution in Nigeria, producing well-rounded individuals who contribute positively to society.',
    },
    [SITE_CONTENT_KEYS.contact]: {
      address: 'Plot 123, Education Avenue, Abuja, Nigeria',
      phone: '+234-XXX-XXX-XXXX',
      email: 'info@habsan.edu.ng',
      office_hours: 'Monday - Friday: 8:00 AM - 4:00 PM',
    },
    [SITE_CONTENT_KEYS.coreValues]: {
      sectionTitle: 'Our Core Values',
      items: [
        { title: 'Excellence', description: 'We strive for the highest standards in all we do' },
        { title: 'Integrity', description: 'We uphold honesty and strong moral principles' },
        { title: 'Innovation', description: 'We embrace modern teaching methods and technology' },
        { title: 'Respect', description: 'We value diversity and treat everyone with dignity' },
      ],
    },
    [SITE_CONTENT_KEYS.admissions]: {
      fees: [
        { level: 'Pre-Nursery - Nursery 2', amount: '₦150,000' },
        { level: 'Primary 1 - Primary 6', amount: '₦200,000' },
        { level: 'JSS 1 - JSS 3', amount: '₦250,000' },
        { level: 'SS 1 - SS 3', amount: '₦300,000' },
      ],
      feesNote: '* Fees are per academic session and subject to review',
      importantDates: [
        'Application availability: Contact the admissions office for current information',
        'Entrance assessment: Details are shared after your application is reviewed',
        'School visits: Arrange a visit with the admissions office',
        'Resumption dates: Confirm the current calendar with the school office',
      ],
      admissionsOffice: [
        'Phone: +234-XXX-XXX-XXXX',
        'Email: admissions@habsan.edu.ng',
        'Office Hours: Mon-Fri, 8:00 AM - 4:00 PM',
        'Location: Plot 123, Education Avenue, Abuja',
      ],
    },
    [SITE_CONTENT_KEYS.idCard]: {
      schoolName: 'HABSAN ACHIEVERS ACADEMY',
      schoolAddress: 'Plot 123, Education Avenue, Abuja, Nigeria',
      schoolPhone: '+234-XXX-XXX-XXXX',
      schoolEmail: 'info@habsan.edu.ng',
      cardTitle: 'OFFICIAL ID CARD',
      logoText: 'HAA',
      accentColor: '#1d4ed8',
      backgroundColor: '#ffffff',
      textColor: '#0f172a',
      footerText: 'If found, please return to school management.',
    },
    [SITE_CONTENT_KEYS.systemSettings]: {
      emailNotifications: true,
      smsNotifications: true,
      resultNotifications: true,
      admissionNotifications: true,
      twoFactorAuth: false,
      sessionTimeout: true,
      sessionDurationMinutes: 30,
      auditLogging: true,
    },
  };
}
