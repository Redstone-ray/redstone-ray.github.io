/*
  Site content. Edit this file to change text, projects, CV entries or links.
  Everything on the page is rendered from here, so no HTML edits are needed
  for routine updates.

  Project fields
    slug      url-safe id, used in links like  #/work/<slug>
    caption   the one sentence shown on the grid tile
    cover     what the tile shows: { type: 'image' | 'video', src, poster?, still?, lead?, fit?, tone?, bg?, scrim?, feather?, aspect }
                still: for an animated .svg cover, a frozen copy shown under reduced motion
                       or when the visitor pauses motion
                lead: false keeps the cover from being repeated at the top of the project page
                fit:  'cover' (default) fills the tile, 'contain' centres a smaller image on bg
                tone: 'dark' = light caption text, 'light' = dark caption text
                scrim: 'strong' darkens the bottom of a busy or bright cover so its caption stays readable
                feather: true fades the edges of a render whose background isn't quite flat
                aspect: tile width / height on desktop
    gallery   media shown inside the project page, in order
                { type: 'image', src, alt, caption?, wide?, aspect?, edge? }   (aspect: only for an .svg without width/height;
                                                                  edge: a hairline round a white-ground image)
                  srcNarrow, aspectNarrow: a tall twin of a wide .svg, shown on phones
                { type: 'video', src, poster, alt, caption? }
                { type: 'compare', before, after, labels: [left, right], alt, caption? }
    hidden    true hides a project without deleting it

  Media can be a path under assets/media/ or a full https:// URL (used for
  Musashi's own Suspension Sense images, see README).

  The Harvard (Aizenberg Lab) and Cornell work is unpublished, so those
  projects show illustrations and simulations made for this site, never lab
  photos, footage or data. The exceptions are images an institution has
  already published (the Wyss 2026 winner; the Harvard CGBC photo of the
  Liquafilm prototype), each credited in its caption.
*/

window.SITE = {
  name: 'Richard Ding',
  shortRole: 'Mechatronics engineer (almost)',
  email: 'richard.ding@uwaterloo.ca',
  location: 'Cambridge, MA · Waterloo, ON',
  links: [
    { label: 'GitHub', url: 'https://github.com/Redstone-ray' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/richard-ding-40b59017a/' },
    { label: 'Aizenberg Lab', url: 'https://aizenberglab.seas.harvard.edu/people/richard-ding' }
  ],

  // Hero. Words wrapped in <em> are set in italic serif in the accent colour.
  hero: {
    eyebrow: 'Mechatronics Engineering, University of Waterloo · Research Fellow, Harvard SEAS',
    headline: 'I build instruments, controllers and machines that move <em>liquid</em>, <em>light</em> and the occasional <em>rocket</em>.',
    hint: 'Press and hold anywhere.'
  },

  about: [
    'I build hardware that moves fluids, light and rockets, and the control systems that keep it all in line.',
    'I study Mechatronics Engineering at the University of Waterloo, and right now I’m a Research Fellow in <a href="https://aizenberglab.seas.harvard.edu/" target="_blank" rel="noopener">Joanna Aizenberg’s lab</a> at Harvard SEAS, where I make liquid-filled windows that tune sunlight and heat, and grow fluid flowers between sheets of glass.',
    'Before that I rebuilt a gravity-drop plunger at Cornell that freezes protein crystals within 10 ms of mixing, prototyped a car ball joint at Musashi that senses its own wear, and led the controls team behind the canards and airbrakes on Waterloo Rocketry’s liquid-fuelled rockets.',
    'When a lab is missing a tool, I usually end up building it.'
  ],

  // Short "fuel gauge" facts on the about section.
  facts: [
    { k: 'Running on', v: 'black iced coffee' },
    { k: 'Favourite food', v: 'poutine' },
    { k: 'Longest ride', v: '1,000+ km around Taiwan' }
  ],

  // Degree progress bar ("Mechatronics engineer (almost)").
  degree: { label: 'Mechatronics engineer', start: '2022-09-01', end: '2027-04-30' },

  cv: {
    education: [
      { when: '2022 – 2027', what: 'BASc, Mechatronics Engineering (Co-op)', where: 'University of Waterloo', note: 'Dean’s List (2026)' },
      { when: '2019 – 2022', what: 'Ontario Secondary School Diploma', where: 'London Central Secondary School', note: 'Governor General’s Academic Medal' }
    ],
    experience: [
      { when: 'Apr 2026 – now', what: 'Research Fellow', where: 'Aizenberg Lab, Harvard SEAS', note: 'Liquafilm hardware co-lead (liquid smart windows), viscous-fingering experiments. Mentored a summer undergraduate researcher.' },
      { when: 'Jan – Apr 2026', what: 'Research Assistant', where: 'Waterloo Microfluidics Lab (Prof. Carolyn Ren)', note: 'Soft compression sleeve for lymphedema: flexible sensors and closed-loop pressure control.' },
      { when: 'May – Aug 2025', what: 'Scientific Instrumentation Development Intern', where: 'Thorne Lab, LASSP, Cornell University', note: 'Gravity-drop mix-and-quench system for time-resolved crystallography.' },
      { when: 'Sep – Dec 2024', what: 'New Product Development Intern', where: 'Musashi Americas', note: 'Smart sensing ball joint: 4-layer automotive PCB, magnetic sensing, CAN firmware, load testing.' },
      { when: 'Apr – Aug 2024', what: 'Research Assistant', where: 'Orthopaedic Mechatronics Lab, University of Waterloo', note: 'Fixtures for 6-axis spinal testers, FEA, 3D-printed vertebrae.' },
      { when: 'Jan – Apr 2024', what: 'Research Assistant', where: 'Engineering IDEAS Clinic, University of Waterloo', note: 'ROS2 TurtleBot navigation modules for robotics and controls courses.' },
      { when: '2023 – 2025', what: 'Controls Lead', where: 'Waterloo Rocketry', note: 'Airbrakes and canards, flight firmware, 6-DoF sims and a CFD pipeline. Led 30+ students; ran “Controls 101” workshops.' }
    ],
    talks: [
      { when: '2025', what: 'Poster', where: 'Canadian Space Conference' },
      { when: '2024', what: 'Podium talk: “Implementation and Verification of Active Altitude Control System”', where: 'Launch Canada' }
    ],
    // Publications. Set show: true to list them.
    publications: { show: false, items: [] },
    awards: [
      { when: '2026', what: 'Dean’s List, University of Waterloo' },
      { when: '2025', what: 'President’s International Experience Award, University of Waterloo' },
      { when: '2023', what: 'President’s Research Award, University of Waterloo' },
      { when: '2022', what: 'Governor General’s Academic Medal' },
      { when: '2022', what: 'Queen Elizabeth Scholarship, City of London' },
      { when: '2022', what: 'President’s Scholarship of Distinction, University of Waterloo' },
      { when: '', what: '1st place, Mini Sumo Autonomous, Manitoba Robot Games' }
    ],
    service: [
      { when: '2024 – now', what: 'Volunteer, Waterloo Engineering Outreach' },
      { when: '2025', what: 'Judge, VEX Robotics' },
      { when: '2023', what: 'Co-lead, UW REACT “Robot in 3 Days”' }
    ],
    skills: [
      { k: 'Design & simulation', v: 'SolidWorks, Fusion 360, Inventor, CATIA, OpenSCAD, Blender, Ansys (FEA/CFD, PyAnsys), COMSOL, KiCad, Altium' },
      { k: 'Code', v: 'Python (Qt, OpenCV, pandas), C/C++, STM32 + FreeRTOS, ESP32/Arduino, ROS2, MATLAB/Simulink, React/TypeScript' },
      { k: 'Build & measure', v: 'Multi-layer PCBs, CAN bus, pneumatics, machining, 3D printing, laser/waterjet, FTIR, solar simulator, thermal imaging' }
    ]
  }
};

window.PROJECTS = [
  {
    slug: 'blooms',
    title: 'Viscous fingering',
    caption: 'A method of growing liquid flowers',
    year: '2026',
    where: 'Aizenberg Lab, Harvard SEAS',
    role: 'Experiments and imaging',
    tags: ['fluid mechanics', 'imaging'],
    body: [
      'Push a thin fluid into a thick one between two plates and its edge can’t stay smooth: it fingers, splits and blooms.',
      'One of our images won Look into the Lab at Visions of the Wyss 2026.'
    ],
    links: [
      { label: 'Visions of the Wyss 2026', url: 'https://wyss.harvard.edu/news/visions-of-the-wyss-2026/' }
    ],
    cover: { type: 'video', src: 'assets/media/blooms/flower.mp4', poster: 'assets/media/blooms/flower-poster.webp', tone: 'dark', scrim: 'strong', aspect: 1, alt: 'Air pushed into molasses between two plates, growing from a single port into a flower of splitting fingers' },
    gallery: [
      { type: 'image', src: 'assets/media/blooms/wyss-2026.webp', alt: 'Four rows of amber fluid blooms on black, each row one injection growing from left to right, some petalled, some ringed, some fringed', caption: 'Visions of the Wyss 2026, Look into the Lab winner. With Raphael Kay and Rafiq Omair.', wide: true }
    ]
  },
  {
    slug: 'liquafilm',
    title: 'Liquafilm',
    caption: 'A window screen that fills with liquid to dim the sun, then drains clear again',
    year: '2026',
    where: 'Aizenberg Lab, Harvard SEAS',
    role: 'Hardware co-lead: mechanical design, controls, installation',
    tags: ['smart windows', 'building energy', 'fluidics', 'Arduino / ESP32', 'CAD'],
    body: [
      'Liquafilm is a retrofittable, fluid-filled window screen. Thin cavities fill with a water-based fluid to dim, blur or filter sunlight, drain to go clear, and hold either state with no standby power.'
    ],
    links: [
      { label: 'Harvard SEAS feature', url: 'https://seas.harvard.edu/news/window-heating-and-cooling' },
      { label: 'HouseZero experimentation, Harvard CGBC', url: 'https://harvardcgbc.org/housezero-experimentation/' }
    ],
    cover: { type: 'image', src: 'assets/media/liquafilm/concept-cover.svg', still: 'assets/media/liquafilm/concept-cover-still.svg', tone: 'light', bg: '#f4f2ee', lead: false, aspect: 1.12, alt: 'Concept illustration: a window screen that fills with amber liquid to dim the sunlight, then drains clear again' },
    gallery: [
      { type: 'image', src: 'https://harvardcgbc.org/wp-content/uploads/2026/10/260821_salata_038-1536x1022.jpg', aspect: 1.503, alt: 'Richard Ding and Raphael Kay beside the Liquafilm prototype, a black-framed panel fitted in a window opening at HouseZero, with a monitor above it', caption: 'Testing the prototype in HouseZero, with Raphael Kay. Photo by Sarah Bastille, via Harvard CGBC.', wide: true },
      { type: 'compare', before: 'assets/media/liquafilm/concept-drained.svg', after: 'assets/media/liquafilm/concept-filled.svg', labels: ['drained', 'filled'], alt: 'The same window drained and filled with amber liquid (concept illustration)', caption: 'Drained and filled.', wide: true },
      { type: 'image', src: 'assets/media/liquafilm/concept-modes.svg', aspect: 2.5, alt: 'Concept diagram of three modes: dim tints the glass amber and weakens the light, blur frosts it and scatters the light, filter lets some colours through and blocks others', caption: 'Dim, blur, filter.', wide: true },
      { type: 'image', src: 'assets/media/liquafilm/concept-layers.svg', aspect: 1.6, alt: 'Exploded concept diagram: the existing window, a thin liquid cavity between two glass sheets, and a frame, with a pump, reservoir and light and temperature sensors', caption: 'The layers.', wide: true }
    ]
  },
  {
    slug: 'crystallography',
    title: 'Gravity-drop mix-and-quench plunger',
    caption: 'A falling plunger that freezes protein crystals less than 10 milliseconds after mixing',
    year: '2025',
    where: 'Thorne Lab, LASSP, Cornell University',
    role: 'Design lead: mechanical, PCB, gas manifold',
    tags: ['scientific instrumentation', 'PCB design', 'cryogenics', '3D printing'],
    body: [
      'Time-resolved crystallography needs a reaction stopped at an exact moment. This instrument mixes a crystal with a ligand and drops it into liquid nitrogen in under 10 ms.',
      'I led the redesign: I merged the legacy electronics into one motor-control PCB, added dual-sensor drop timing, and designed a gas-exchange manifold that clears cold gas so samples are not pre-cooled on the way down. It is built from 3D-printed and off-the-shelf parts and takes standard sample mounts, so a lab without much money can build one.',
      'Unpublished, so these are illustrations.'
    ],
    cover: { type: 'image', src: 'assets/media/crystallography/concept-cover.svg', still: 'assets/media/crystallography/concept-cover-still.svg', tone: 'light', bg: '#f4f2ee', aspect: 1.45, alt: 'Concept illustration of a gravity-drop plunger: a protein crystal in a sample loop falls through a fine ligand spray and two ring-shaped timing gates into a glass dewar of liquid nitrogen, under 10 ms from mix to quench' },
    gallery: [
      { type: 'image', src: 'assets/media/crystallography/concept-system.svg', aspect: 1.6, alt: 'Concept schematic of the plunger’s electronics: a single motor-control board wired to the drop release, the ligand sprayer, two ring-shaped timing sensors, a gas-exchange manifold that sweeps cold vapour away from the dewar opening, and the liquid-nitrogen dewar', caption: 'One board runs it all.', wide: true },
      { type: 'image', src: 'assets/media/crystallography/concept-timeline.svg', aspect: 3.46, srcNarrow: 'assets/media/crystallography/concept-timeline-narrow.svg', aspectNarrow: 0.5714, alt: 'A timeline from 0 to 300 milliseconds. The plunger’s mix-to-quench, under 10 ms, is a tiny sliver at the very start. A blink, about 100–150 ms, and pressing a button, about 250 ms, come much later.', caption: 'Under 10 ms, before you could blink.', wide: true }
    ]
  },
  {
    slug: 'rocketry',
    title: 'Waterloo Rocketry: canards and airbrakes',
    caption: 'Fins that keep a student rocket from spinning, and brakes that stop it at the right height',
    year: '2023 – 2025',
    where: 'Waterloo Rocketry · Launch Canada',
    role: 'Controls Lead',
    tags: ['controls', 'state estimation', 'STM32 / FreeRTOS', 'Ansys CFD', 'machining'],
    body: [
      'I led the controls subsystem (30+ students) on Waterloo Rocketry’s liquid-fuelled rockets, starting with Borealis: Canada’s first liquid bi-propellant rocket, which flew on ethanol and nitrous oxide to 19,212 ft at Launch Canada 2024 and took first place in the Advanced category. My first year I worked on almost every part of a solid-motor demo rocket that we built in seven weeks to prove out parachute recovery.',
      'The canards are small fins the flight computer steers to stop the rocket rolling. I worked on the mechanism, the controller and state estimator (LQR with a Kalman filter), the STM32/FreeRTOS flight firmware, 6-DoF MATLAB/Simulink sims and a PyAnsys CFD pipeline for the aerodynamics.',
      'Borealis flew airbrakes: three panels that one servo drives out together through a spiral cam plate, steered to a target apogee by a Madgwick-filter state estimate and an RK4 apogee prediction, with drag from Ansys CFD. I presented them as a podium talk at Launch Canada 2024.'
    ],
    links: [
      { label: 'Borealis', url: 'https://www.waterloorocketry.com/rockets/borealis' }
    ],
    cover: { type: 'video', src: 'assets/media/canards/bench.mp4', poster: 'assets/media/canards/bench-poster.webp', tone: 'dark', aspect: 1.78, alt: 'The canard module tilting on the bench while its fins respond' },
    gallery: [
      { type: 'image', src: 'assets/media/canards/borealis.webp', alt: 'Render of Borealis lying horizontal: a white and silver airframe with a green and pink nose cone and blue fins', caption: 'Borealis. Image: Waterloo Rocketry.', wide: true },
      { type: 'image', src: 'assets/media/canards/parts.webp', alt: 'Canard fin, bearing block, bearings, shaft and bevel gear laid out on a grey bench', caption: 'Canard parts, before assembly.', wide: true },
      { type: 'image', src: 'assets/media/canards/bearing.webp', alt: 'A machined aluminium bearing block holding a large thin-section ball bearing', caption: 'A machined bearing block.' },
      { type: 'image', src: 'assets/media/canards/mechanism.webp', alt: 'Top view of the canard plate with the fin shafts, bearing blocks and servo assembled', caption: 'The actuation mechanism on its plate.' },
      { type: 'image', src: 'assets/media/canards/electronics.webp', alt: 'Underside of the canard plate with the control boards and wiring installed', caption: 'Wired up.' },
      { type: 'image', src: 'assets/media/canards/assembly.webp', alt: 'Assembled canard section of the rocket', caption: 'Canard section, assembled.' },
      { type: 'video', src: 'assets/media/canards/flight.mp4', poster: 'assets/media/canards/flight-poster.webp', alt: 'Onboard camera on a test flight: a canard fin in the foreground as the ground falls away below', caption: 'Onboard, on a test flight.' },
      { type: 'image', src: 'assets/media/airbrakes/prototype.webp', alt: 'A red and white 3D-printed airbrake mechanism on a desk, its white petals partly deployed from under the red ring', caption: 'A printed airbrake.' }
    ]
  },
  {
    slug: 'compression-sleeve',
    title: 'Compression sleeve',
    caption: 'A soft sleeve that squeezes a swollen arm in rhythm, and measures it while it works',
    year: '2026',
    where: 'Waterloo Microfluidics Lab',
    role: 'Sensors and embedded control',
    tags: ['wearables', 'soft robotics', 'flexible sensors', 'PID', 'embedded'],
    body: [
      'Lymphedema, a swelling of the arm or leg, is treated with rhythmic compression. This wearable squeezes the arm in waves with soft compression bands, so the therapy can happen at home instead of strapped to a machine.',
      'I integrated flexible printed sensors that track the limb’s volume and the pressure on it, and wrote the embedded closed-loop pressure control (PID) and its web control panel.'
    ],
    links: [
      { label: 'Thesis abstract (UWSpace)', url: 'https://uwspace.uwaterloo.ca/items/d107b5b4-d82c-41d2-bde6-e74b09c0f955' }
    ],
    cover: { type: 'video', src: 'assets/media/sleeve/sleeve-loop.mp4', poster: 'assets/media/sleeve/sleeve-loop-poster.webp', tone: 'dark', scrim: 'strong', aspect: 0.8, alt: 'A white mannequin wearing the compression sleeve from shoulder to glove, with clear tubes running down to a black motor pack on the belt' },
    gallery: [
      { type: 'image', src: 'assets/media/sleeve/sleeve-full.webp', alt: 'A white mannequin wearing the compression sleeve. Fabric bands sit on the upper arm and forearm, there is a cable cuff at the wrist, and clear tubes run down the chest to a black two-spool motor pack on the belt.', caption: 'On a mannequin.' },
      { type: 'video', src: 'assets/media/sleeve/sleeve-loop.mp4', poster: 'assets/media/sleeve/sleeve-loop-poster.webp', alt: 'A white mannequin arm wearing the compression sleeve. Two fabric bands on the forearm tighten and release as the drive cables pull, and the clear tubes run down to the motor pack at the waist.', caption: 'The bands tightening and letting go.' }
    ]
  },
  {
    slug: 'nightline',
    title: 'Nightline',
    caption: 'Two bedside lamps: press one, and the other, far away, starts to glow',
    year: '2026',
    where: 'Personal project',
    role: 'Everything: hardware, firmware, enclosure, networking',
    tags: ['ESP32', 'embedded C', 'audio', 'WireGuard', 'OpenSCAD'],
    body: [
      'A pair of intercom lamps, made as a gift. Press the knob and the other lamp glows and chimes. When they answer, a live audio line opens over the internet through a small WireGuard server.',
      'Turn the knob for volume, double-click to send a “goodnight” pulse of warm light, and a faint ember glow means the other lamp is online. I wrote the ESP-IDF firmware (I²S audio, LED ring, echo ducking), the server, and the parametric “sun” and “moon” enclosures.'
    ],
    cover: { type: 'image', src: 'assets/media/nightline/sun.webp', hover: 'assets/media/nightline/moon.webp', tone: 'light', bg: '#f3f2ef', aspect: 1, alt: 'Exploded render of a bedside lamp with a ridged sun-shaped crown' },
    gallery: [
      { type: 'compare', before: 'assets/media/nightline/sun.webp', after: 'assets/media/nightline/moon.webp', labels: ['sun', 'moon'], alt: 'The sun and moon versions of the lamp enclosure', caption: 'Sun and moon.' }
    ]
  },
  {
    slug: 'ball-joint',
    title: 'Smart sensing ball joint',
    caption: 'A car suspension joint that can tell you its own angle, ride height and wear',
    year: '2024',
    where: 'Musashi Americas',
    role: 'New Product Development Intern',
    tags: ['automotive', 'PCB design', 'magnetic sensing', 'CAN bus'],
    body: [
      'Ball joints wear out silently. At Musashi I prototyped the sensing for a ball joint that measures its own oscillation angle and axial movement with non-contact magnetic sensing, so a car can report its ride height, payload and wear. Musashi has since announced the Angle & Wear Sensing Ball Joint, powered by its patent-pending Suspension Sense™ technology.',
      'I designed a 4-layer automotive-grade PCB, wrote the acquisition firmware with CAN bus output so it plugs into the vehicle’s existing diagnostics, and ran tensile and torsional load tests on production joints.'
    ],
    links: [
      { label: 'Musashi’s announcement', url: 'https://musashiamericas.com/2026/01/12/introducing-suspension-sense-technology/' }
    ],
    cover: { type: 'image', src: 'https://musashiamericas.com/wp-content/uploads/2026/01/SSMusashi2.Crop_-scaled.jpg', tone: 'dark', scrim: 'strong', lead: false, aspect: 1, alt: 'Close-up of a Suspension Sense ball joint fitted to an aluminium steering knuckle (image: Musashi Americas)' },
    gallery: [
      { type: 'image', src: 'https://musashiamericas.com/wp-content/uploads/2026/01/Musashi-E3.jpg', alt: 'Musashi product poster for Suspension Sense, the angle and wear sensing ball joint, with the sensor highlighted inside a cutaway joint', caption: 'Image: Musashi Americas.' },
      { type: 'image', src: 'https://musashiamericas.com/wp-content/uploads/2026/01/SSMusashi1.Crop_-scaled.jpg', alt: 'A Suspension Sense ball joint on a demonstration suspension rig, with a placard reading Suspension Sense Ball Joint', caption: 'On a demo rig. Image: Musashi Americas.' },
      { type: 'image', src: 'https://musashiamericas.com/wp-content/uploads/2026/01/Musashi-Infographic-2048x1152.jpg', alt: 'Cross-section infographic of the ball joint, labelling angle detection, wear detection, non-contact sensing, a stand-alone design, a sealed and compact package, and CAN bus output', caption: 'In cross-section. Image: Musashi Americas.', wide: true, edge: true },
      { type: 'image', src: 'https://musashiamericas.com/wp-content/uploads/2026/01/SSMusashiinfo.jpg', alt: 'Diagram: a magnet sensor in the joint detects the change in stud angle, which is converted into ride-height displacement over time', caption: 'Image: Musashi Americas.', wide: true, edge: true }
    ]
  },
  {
    slug: 'aroma',
    title: 'Aroma',
    caption: 'A diffuser that picks a scent to match the song you’re playing',
    year: '2024',
    where: 'Personal project',
    role: 'Everything: mechanical, PCB, firmware, web UI',
    tags: ['ESP32', 'PCB design', 'IoT', 'peristaltic pumps'],
    body: [
      'Inspired by the scent effects on theme-park rides. Aroma has swappable essential-oil reservoirs, peristaltic pumps to dose them and an ultrasonic atomizer.',
      'A custom ESP32 board runs the pumps, water-level sensing, an LCD, Bluetooth and a web scheduler, and the firmware changes scent to fit whatever music is playing.'
    ],
    links: [{ label: 'Code on GitHub', url: 'https://github.com/Redstone-ray/Aroma' }],
    cover: { type: 'image', src: 'assets/media/aroma/render.webp', tone: 'light', bg: '#ffffff', aspect: 1.123, alt: 'Render of the diffuser with a bank of oil reservoirs' },
    gallery: [
      { type: 'video', src: 'assets/media/aroma/running.mp4', poster: 'assets/media/aroma/running-poster.webp', alt: 'Render of Aroma running: a slug of lavender oil, then orange, climbs out of its glass vial through a thin tube and over the cork to the pumps, while mist rises from the brass chimney on the mixing tank', caption: 'The animation is a render.' },
      { type: 'image', src: 'assets/media/aroma/lcd.webp', alt: 'Custom circuit board with an LCD reading Aroma, scent lavender, water low', caption: 'The board.' },
      { type: 'image', src: 'assets/media/aroma/studio.webp', alt: 'Render of Aroma: four glass vials of essential oil in an aluminium rack, a frosted mixing tank with a walnut lid and brass chimney, and a water bottle, on a white base with a walnut deck, an LCD and a knob', caption: 'The full assembly.' },
      { type: 'image', src: 'assets/media/aroma/render.webp', alt: 'Render of the diffuser with a bank of oil reservoirs', caption: 'The reservoir bank.' }
    ]
  },
  {
    slug: 'ball-balancer',
    title: 'Stewart Platform',
    caption: 'The tilting ball machine',
    year: '2025',
    where: 'University of Waterloo, MTE 380 (team of five)',
    role: 'Controls and modelling',
    tags: ['PID', 'force-torque sensing', 'parallel mechanisms', 'Simulink', 'computer vision'],
    body: [
      'A team project: a 3-DoF Stewart platform, where three servos tilt a plate to keep a ball where you ask. The course version tracks a 2.7 g ping-pong ball with a camera. We found the ball by feel instead: a three-axis force-torque sensor under the plate reads the tipping moments the ball makes.',
      'That took a 538 g steel ball, 200 times heavier, and the platform was rebuilt around it: a topology-optimized plate 14% lighter and 12% stiffer than a standard cutout design, wider links, and a protection circuit for servos the falling ball could back-drive. Decoupled x and y PID loops keep it balanced, and a Simulink study compared trajectory planners. We also built a spherical parallel manipulator with pin joints only, to show the ball joints could go.'
    ],
    links: [
      { label: 'Code on GitHub', url: 'https://github.com/Redstone-ray/3YDP' }
    ],
    cover: { type: 'video', src: 'assets/media/balancer/demo.mp4', poster: 'assets/media/balancer/demo-poster.webp', tone: 'dark', bg: '#000000', aspect: 1.778, alt: 'The finished platform holding a ball on its plate in a dark room, its LED ring turning green once the ball is balanced' },
    gallery: [
      { type: 'video', src: 'assets/media/balancer/demo.mp4', poster: 'assets/media/balancer/demo-poster.webp', alt: 'The finished platform holding a ball on its plate in a dark room, its LED ring turning green once the ball is balanced', caption: 'Balanced: the ring turns green.', wide: true },
      { type: 'video', src: 'assets/media/balancer/stewart.mp4', poster: 'assets/media/balancer/stewart-poster.webp', alt: 'Animated drawing of a three-servo Stewart platform tilting its plate to roll a steel ball to a series of setpoints and around a circle, with a top view beside it', caption: 'The animation is simulated.' },
      { type: 'image', src: 'assets/media/balancer/platform.webp', alt: 'The finished platform: a black plate on three dark linkages driven by servos on a clear acrylic base, lit blue from behind', caption: 'The finished platform.' },
      { type: 'image', src: 'assets/media/balancer/platform-cad.webp', alt: 'CAD of the redesigned platform: a topology-optimized plate over a load-cell plate, three linkages and three servos on a base plate', caption: 'The heavy-ball redesign, in CAD.' },
      { type: 'image', src: 'assets/media/balancer/plate.webp', alt: 'A circular plate with organic, branching cut-outs from topology optimization', caption: 'A topology-optimized plate.' },
      { type: 'image', src: 'assets/media/balancer/spm-photo.webp', alt: 'A small spherical parallel manipulator with curved white links holding an egg on its platform', caption: 'A spherical parallel manipulator, without ball joints.' },
      { type: 'image', src: 'assets/media/balancer/beam.webp', alt: 'CAD render of the beam balancer. A grey channel beam is tilted on a pivot post, with a ball resting in it and a hobby servo driving the beam through a two-bar linkage.', caption: 'The beam balancer, in CAD.' }
    ]
  },
  {
    slug: 'sumo',
    title: 'Sumo robot',
    caption: 'A pink, duct-taped robot that shoves other robots out of the ring',
    year: 'High school',
    where: 'Mini Sumo Autonomous, Manitoba Robot Games',
    role: 'Builder and programmer',
    tags: ['Arduino', 'autonomy', 'sensors', '1st place'],
    body: [
      'A fully autonomous mini-sumo robot. Ultrasonic “eyes” find the opponent, IR sensors keep it off the edge of the ring, and an Arduino makes the calls in real time. It runs on a LiPo with an onboard voltmeter.',
      'It took first place.'
    ],
    cover: { type: 'image', src: 'assets/media/sumo/robot.webp', tone: 'dark', scrim: 'strong', aspect: 1.33, alt: 'A small pink duct-taped robot with ultrasonic sensors and a voltage display' },
    gallery: []
  },
  {
    slug: 'turtlebots',
    title: 'TurtleBot navigation labs',
    caption: 'Robots that drive around a pretend warehouse and stop at stop signs',
    year: '2024',
    where: 'Engineering IDEAS Clinic, University of Waterloo',
    role: 'Module developer',
    tags: ['ROS2', 'robotics', 'computer vision', 'teaching'],
    body: [
      'I wrote ROS2 navigation and control modules for Waterloo’s robotics and controls courses. TurtleBots drive through obstacle courses, act out warehouse runs and react to what they see, including stop signs.'
    ],
    cover: { type: 'image', src: 'assets/media/turtlebot/stop-sign.webp', tone: 'dark', aspect: 1, alt: 'A robot camera view with a detected stop sign in a bounding box' },
    gallery: []
  },
  {
    slug: 'goosenator',
    title: 'The Goosenator',
    caption: 'A robot that sorts goose eggs by colour, for a campus full of geese',
    year: '2022',
    where: 'University of Waterloo, first-year project',
    role: 'Design and programming',
    tags: ['C', 'autonomy', 'colour sensing'],
    body: [
      'Waterloo has a lot of geese. Our first-year robot follows programmable paths, picks up circular “eggs”, sorts them by colour and drops them off, all in C. It started as hand sketches of the egg carrier.'
    ],
    cover: { type: 'image', src: 'assets/media/goosenator/robot.webp', hover: 'assets/media/goosenator/sketch.webp', tone: 'dark', aspect: 1.34, alt: 'A kit-built robot with a Goosenator sign' },
    gallery: [
      { type: 'compare', before: 'assets/media/goosenator/sketch.webp', after: 'assets/media/goosenator/robot.webp', labels: ['sketch', 'robot'], alt: 'Hand sketch of the mechanism and the finished robot', caption: 'From sketch to robot.' }
    ]
  }
];

// Rows on the work grid (desktop). Tiles in a row share one height; widths follow each cover's aspect.
window.LAYOUT = [
  ['blooms', 'liquafilm', 'compression-sleeve'],
  ['crystallography', 'rocketry'],
  ['nightline', 'ball-joint', 'ball-balancer'],
  ['aroma', 'sumo', 'turtlebots', 'goosenator']
];
