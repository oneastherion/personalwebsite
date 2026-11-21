// All copy lives here. Facts only. See the brief: no retired claims, no Astherion IP, no Abbott detail.

export const site = {
  name: 'Juan Gonzalez Flores',
  fullName: 'Juan A. Gonzalez Flores',
  url: 'https://www.juangonzalezflores.com',
  email: 'juan.gonzalezflores101@gmail.com',
  linkedin: 'https://www.linkedin.com/in/juangonzalezflores',
  resume: '/juan-gonzalez-flores-resume.pdf',
  location: 'San Francisco Bay Area, CA',
  title: 'Juan Gonzalez Flores | Biomedical engineer and founder of Astherion',
  description:
    'Biomedical engineer who builds and validates physiological sensing hardware: firmware, test methods and clinical data. Founder and lead engineer of Astherion.',
}

export const hero = {
  lead: 'I’m a biomedical engineer. I build and validate physiological sensing hardware.',
  sub: 'Founder and lead engineer of Astherion.',
  tagline: 'Biomedical Engineer. Builder. Strategist.',
  oath: 'From the discipline of the oath to the frontier of space. Building what medicine will become.',
  image:
    'A figure that changes gear as you scroll: a knight, a graduate, a scientist and an astronaut.',
}

export const chapters = [
  { id: 'chronicle', env: 'forge', label: 'The Chronicle', altitude: '0 m', alt: 0 },
  { id: 'arsenal', env: 'dawn', label: 'The Codex', altitude: '3,000 m', alt: 3000 },
  { id: 'campaigns', env: 'atmosphere', label: 'The Campaigns', altitude: '12,000 m', alt: 12000 },
  { id: 'astherion', env: 'orbit', label: 'Astherion', altitude: '408 km', alt: 408000 },
  { id: 'frontier', env: 'deep', label: 'The Next Frontier', altitude: '384,000 km', alt: 384000000 },
]

export const sections = {
  chronicle: { title: 'The Chronicle' },
  arsenal: { title: 'The Codex', sub: 'Tools, languages and domains, forged through years of applied work.' },
  campaigns: { title: 'The Campaigns', sub: 'Work and projects. Open a patch for the facts.' },
  astherion: { title: 'Astherion' },
  frontier: { title: 'The Next Frontier' },
}

// The Chronicle: the story first, then the record in order.
export const hall = {
  story: [
    'I spent years watching the gap between what’s possible in medical devices and what’s available to the people who actually need it.',
    'At UT Southwestern I built automated research pipelines for cardiovascular and anesthesiology trials, and acquired data in the operating room during 20+ cardiac surgeries. I learned what medical-grade actually means: reproducibility, validation, accountability. I learned that physiological data is only valuable if you can extract signal from noise.',
    'Then I realized: the wrist gave us heart rate. The finger gave us sleep. The largest, most information-rich surface of the body was still going unmeasured. So I taught myself what I didn’t know, embedded systems, sensor fusion, firmware and full-stack mobile, and built a prototype to prove it.',
    'The first prototype ran on an ESP32. The alpha hardware runs on a Nordic nRF52840 with 4 IMUs and 10 temperature probes, brought up over 21 logged bench runs. Bootstrapped. Alone. Now I’m building the platform that turns that data into AI.',
    'This is not a career. It is a campaign.',
  ],
  entries: [
    {
      org: 'Tarrant County College',
      place: '',
      role: 'A.S. Chemistry',
      dates: 'May 2021',
      text: 'Cornerstone Honors, Dean’s List.',
    },
    {
      org: 'Sherwin-Williams',
      place: 'Garland, TX',
      role: 'Project and process engineering co-op',
      dates: 'Jan to May 2023',
      text: 'I ran Design of Experiments across 8 process parameters. Output consistency improved about 15%.',
    },
    {
      org: 'The University of Texas at Dallas',
      place: '',
      role: 'B.S. Biomedical Engineering',
      dates: 'Dec 2024',
      text: '',
    },
    {
      org: 'UT Southwestern Medical Center',
      place: 'Dallas, TX',
      role: 'Research Technician, cardiovascular and thoracic anesthesiology research',
      dates: 'Mar 2025 to Jan 2026',
      text: '',
    },
    {
      org: 'Self-taught',
      place: '',
      role: 'Embedded systems, firmware, sensor fusion, CAD, full-stack mobile',
      dates: '',
      text: '',
    },
    {
      org: 'Astherion',
      place: '',
      role: 'Founder and lead engineer',
      dates: 'Jun 2025 to present',
      text: 'Building a sensor-integrated performance garment.',
    },
  ],
}

// The Codex: the book of tools. Each group is a heading and a list.
export const arsenal = {
  groups: [
    { group: 'Languages and computation', items: ['MATLAB (advanced)', 'Python', 'C/C++', 'SQL', 'R', 'JavaScript and TypeScript', 'React and React Native'] },
    { group: 'Engineering and signal processing', items: ['Biosignal processing', 'EDA/GSR analysis', 'ECG/HR pipelines', 'IMU sensor fusion', 'Spectral analysis', 'Filtering and artifact removal'] },
    { group: 'Data and infrastructure', items: ['Epic EHR extraction', 'REDCap', 'Clinical data pipelines', 'Automated reporting', 'Reproducible research workflows'] },
    { group: 'Medical and clinical', items: ['Cardiovascular physiology', 'Anesthesiology research', 'Perioperative monitoring', 'Clinical trial data management', 'Clinical data acquisition'] },
    { group: 'Hardware and wearables', items: ['ESP32 and nRF52 microcontrollers', 'Embedded firmware: C/C++, FreeRTOS, BLE', 'Hardware bring-up and debug', 'Biosensor integration', 'Wearable device architecture'] },
    { group: 'Quality and test', items: ['Test methods and V&V', 'Failure analysis', 'ISO 13485', 'ISO 14971', 'FDA 21 CFR Part 820 (QMSR)'] },
    { group: 'Strategy and leadership', items: ['Product vision', 'Technical architecture', 'Research design', 'Cross-functional communication', 'Venture building'] },
  ],
}

export const firstLight = {
  org: 'UT Southwestern Medical Center',
  place: 'Dallas, TX',
  role: 'Research Technician',
  dates: 'Mar 2025 to Jan 2026',
  paragraphs: [
    'I acquired real-time hemodynamic data in the operating room during 20+ cardiac surgeries for a Phase 3 trial.',
    'Back at the desk I built the tools that made the data usable: MATLAB code that processes 200+ Epic records a day, and a MATLAB and Python pipeline that cut dataset turnaround from 4–8 hours to 1–2 hours.',
  ],
  tools: 'MATLAB, Python, clinical data acquisition',
}

export const thinAir = {
  org: 'Abbott Diabetes Care',
  place: 'Alameda, CA',
  role: 'Complaint Investigations Technician',
  contract: 'Contract via Talent Solutions',
  dates: 'Feb 2026 to present',
  paragraphs: [
    'I do hands-on electronic test and failure analysis on returned glucose sensors, meters and test strips, under FDA 21 CFR Part 820 (QMSR) and ISO 13485.',
  ],
  tools: 'Failure analysis, test methods and V&V, ISO 13485',
}

export const orbit = {
  org: 'Astherion, Inc.',
  role: 'Founder and lead engineer',
  dates: 'Jun 2025 to present',
  note: 'Incorporated Oct 2025',
  lead: 'Astherion is building a sensor-integrated performance garment. I’m the sole engineer across firmware, the iOS app and the backend.',
  outcomes: [
    '4 IMUs and 10 temperature probes on an nRF52840 sensor hub.',
    '21 logged bench runs to bring up the alpha hardware.',
    'Fault-tolerant firmware, with the companion iOS app and backend held to 9,206 passing tests.',
    'A 5-unit alpha batch is in build for a supervised pilot cohort.',
  ],
  buildLog: { label: 'Read the build log', href: '/astherion/' },
}

// Patches: each opens to real facts. `shape` and `emblem` pick the drawn art.
export const patches = {
  utsw: {
    id: 'utsw',
    shape: 'shield',
    emblem: 'pressure',
    name: 'UT Southwestern',
    stat: 'Collected data from 20+ cardiac surgeries',
    kicker: 'Research Technician, Mar 2025 to Jan 2026',
    facts: [
      'Acquired real-time hemodynamic data in the operating room during 20+ cardiac surgeries for a Phase 3 trial.',
      'Built MATLAB tools that process 200+ Epic records a day and run automated EEG artifact detection across 50+ datasets, cutting manual review about 40%.',
      'Built a MATLAB and Python pipeline that cut dataset turnaround from 4–8 hours to 1–2 hours.',
      'Supported data acquisition and management across multiple research studies.',
    ],
  },
  abbott: {
    id: 'abbott',
    shape: 'octagon',
    emblem: 'sensor',
    name: 'Abbott',
    stat: 'FDA QMSR, ISO 13485',
    kicker: 'Complaint Investigations Technician, Feb 2026 to present',
    facts: [
      'Contract via Talent Solutions, Alameda, CA.',
      'Hands-on electronic test and failure analysis on returned glucose sensors, meters and test strips.',
      'Work is done under FDA 21 CFR Part 820 (QMSR) and ISO 13485.',
    ],
  },
  astherion: {
    id: 'astherion',
    shape: 'disc',
    emblem: 'orbit',
    name: 'Astherion',
    stat: '9,206 passing tests',
    kicker: 'Founder and lead engineer, Jun 2025 to present',
    facts: [
      'Incorporated Oct 2025. I’m the sole engineer across firmware, the iOS app and the backend.',
      'First prototype on an ESP32 with optical, motion and temperature sensing, then the sensor hub moved to a Nordic nRF52840 for alpha hardware with 4 IMUs and 10 temperature probes.',
      'Brought up the alpha hardware over 21 logged bench runs.',
      'Fault-tolerant firmware (bounded I/O, sensor health monitoring, test-proven wire format), plus the companion iOS app and backend, held to 9,206 passing tests.',
      'A 5-unit alpha batch is in build for a supervised pilot cohort.',
      'Ascendra One is the hardware, Aetheris is the app and Atlas is the agent.',
    ],
    link: { label: 'Read the build log', href: '/astherion/' },
  },
  thermal: {
    id: 'thermal',
    shape: 'diamond',
    emblem: 'band',
    name: 'Thermal controller',
    stat: '±0.5 °C',
    kicker: 'Closed-loop control',
    facts: ['Closed-loop thermal controller holding ±0.5 °C for corneal-tissue nanofiber fabrication.'],
  },
  cnn: {
    id: 'cnn',
    shape: 'pennant',
    emblem: 'lobes',
    name: 'Lung volume CNN',
    stat: '80–90% accuracy',
    kicker: 'Convolutional neural network',
    facts: [
      'CNN lung volume estimation with 80–90% accuracy across 150+ datasets, measured against clinician-reviewed ground truth.',
    ],
  },
  wavy: {
    id: 'wavy',
    shape: 'pill',
    emblem: 'wave',
    name: 'Wavy',
    stat: 'Public TestFlight beta',
    kicker: 'Solo iOS audio app',
    facts: ['Wavy is a solo iOS audio app, in public TestFlight beta.'],
  },
}

export const deepSpace = {
  line: 'If you’re building sensing hardware, write to me.',
  footer: '© 2026 Juan Gonzalez Flores',
}

// The separate Astherion page. Dates only where I have them.
export const astherionPage = {
  title: 'Astherion: how I built it, in order | Juan Gonzalez Flores',
  description:
    'A build log for Astherion, a sensor-integrated performance garment: ESP32 prototype, nRF52840 alpha hardware, 21 bench runs, fault-tolerant firmware, iOS app and backend.',
  h1: 'Building Astherion',
  intro:
    'Astherion is building a sensor-integrated performance garment. I’m the founder and lead engineer, and the sole engineer across firmware, the iOS app and the backend. This is the work in the order I did it.',
  meta: [
    { k: 'Started', v: 'Jun 2025' },
    { k: 'Incorporated', v: 'Oct 2025' },
    { k: 'Role', v: 'Founder and lead engineer' },
  ],
  stages: [
    {
      n: 1,
      title: 'First prototype',
      text: 'The first prototype ran on an ESP32 with optical, motion and temperature sensing.',
      stat: null,
    },
    {
      n: 2,
      title: 'Alpha hardware',
      text: 'I moved the sensor hub to a Nordic nRF52840. The alpha hardware carries 4 IMUs and 10 temperature probes.',
      stat: { value: '4 + 10', unit: 'IMUs and temperature probes' },
    },
    {
      n: 3,
      title: 'Bring-up',
      text: 'I brought up the alpha hardware over 21 logged bench runs.',
      stat: { value: '21', unit: 'logged bench runs', ticks: 21 },
    },
    {
      n: 4,
      title: 'Firmware that tolerates faults',
      text: 'The firmware is built to keep working when parts of the system do not: bounded I/O, sensor health monitoring and a wire format proven by tests.',
      stat: null,
    },
    {
      n: 5,
      title: 'App and backend',
      text: 'I built the companion iOS app and the backend as well. The firmware, app and backend are held to 9,206 passing tests.',
      stat: { value: '9,206', unit: 'passing tests' },
    },
    {
      n: 6,
      title: 'Alpha batch',
      text: 'A 5-unit alpha batch is in build for a supervised pilot cohort. No one is wearing the hardware yet.',
      stat: { value: '5', unit: 'units in build' },
    },
  ],
  names: 'Ascendra One is the hardware, Aetheris is the app and Atlas is the agent.',
  leftOut:
    'This page leaves out sensor placement, construction and firmware internals on purpose.',
  back: { label: 'Back to the climb', href: '/' },
}
