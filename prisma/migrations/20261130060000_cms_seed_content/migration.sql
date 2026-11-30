-- CMS seed content: copies the previously hardcoded website text into editable CMS tables.
-- Idempotent and additive: existing rows are never modified except NULL-only defaults on SchoolSetting.

INSERT INTO "NavigationItem" ("id","location","label","href","openInNewTab","isHighlighted","enabled","sortOrder","createdAt","updatedAt")
SELECT * FROM (VALUES
  ('seed-nav-header-1','HEADER'::"NavLocation",'About','/about',false,false,true,10,NOW(),NOW()),
  ('seed-nav-header-2','HEADER'::"NavLocation",'Academics','/academics',false,false,true,20,NOW(),NOW()),
  ('seed-nav-header-3','HEADER'::"NavLocation",'Administration','/administration',false,false,true,30,NOW(),NOW()),
  ('seed-nav-header-4','HEADER'::"NavLocation",'News & Notices','/news',false,false,true,40,NOW(),NOW()),
  ('seed-nav-header-5','HEADER'::"NavLocation",'Events','/events',false,false,true,50,NOW(),NOW()),
  ('seed-nav-header-6','HEADER'::"NavLocation",'Gallery','/gallery',false,false,true,60,NOW(),NOW()),
  ('seed-nav-header-7','HEADER'::"NavLocation",'Contact','/contact',false,false,true,70,NOW(),NOW()),
  ('seed-nav-header-8','HEADER'::"NavLocation",'Admissions','/admissions',false,true,true,80,NOW(),NOW()),
  ('seed-nav-topbar-1','TOPBAR'::"NavLocation",'Downloads','/downloads',false,false,true,10,NOW(),NOW()),
  ('seed-nav-topbar-2','TOPBAR'::"NavLocation",'Contact office','/contact',false,false,true,20,NOW(),NOW()),
  ('seed-nav-footer_explore-1','FOOTER_EXPLORE'::"NavLocation",'About school','/about',false,false,true,10,NOW(),NOW()),
  ('seed-nav-footer_explore-2','FOOTER_EXPLORE'::"NavLocation",'Academics','/academics',false,false,true,20,NOW(),NOW()),
  ('seed-nav-footer_explore-3','FOOTER_EXPLORE'::"NavLocation",'Administration','/administration',false,false,true,30,NOW(),NOW()),
  ('seed-nav-footer_explore-4','FOOTER_EXPLORE'::"NavLocation",'Leadership & Management','/leadership',false,false,true,40,NOW(),NOW()),
  ('seed-nav-footer_explore-5','FOOTER_EXPLORE'::"NavLocation",'Gallery','/gallery',false,false,true,50,NOW(),NOW()),
  ('seed-nav-footer_explore-6','FOOTER_EXPLORE'::"NavLocation",'Achievements','/achievements',false,false,true,60,NOW(),NOW()),
  ('seed-nav-footer_helpful-1','FOOTER_HELPFUL'::"NavLocation",'Admissions','/admissions',false,false,true,10,NOW(),NOW()),
  ('seed-nav-footer_helpful-2','FOOTER_HELPFUL'::"NavLocation",'News & Notices','/news',false,false,true,20,NOW(),NOW()),
  ('seed-nav-footer_helpful-3','FOOTER_HELPFUL'::"NavLocation",'Events','/events',false,false,true,30,NOW(),NOW()),
  ('seed-nav-footer_helpful-4','FOOTER_HELPFUL'::"NavLocation",'Downloads','/downloads',false,false,true,40,NOW(),NOW()),
  ('seed-nav-footer_contact-1','FOOTER_CONTACT'::"NavLocation",'Contact office','/contact',false,false,true,10,NOW(),NOW()),
  ('seed-nav-footer_contact-2','FOOTER_CONTACT'::"NavLocation",'Parent enquiries','/admissions#enquiry',false,false,true,20,NOW(),NOW()),
  ('seed-nav-footer_contact-3','FOOTER_CONTACT'::"NavLocation",'Careers','/contact',false,false,false,30,NOW(),NOW())
) AS v WHERE NOT EXISTS (SELECT 1 FROM "NavigationItem");

INSERT INTO "HomeSection" ("id","type","eyebrow","title","description","content","ctaLabel","ctaHref","enabled","sortOrder","createdAt","updatedAt")
SELECT * FROM (VALUES
  ('seed-home-hero','hero','Ruabandha · Bhilai · Chhattisgarh','Learning. Character. Possibility.','An environment where students are encouraged to learn, grow and develop strong values through curiosity, confidence and holistic development.','{"secondaryCtaLabel":"Admissions","secondaryCtaHref":"/admissions","note":"Learning beyond the classroom"}'::jsonb,'Explore our school','/about',true,10,NOW(),NOW()),
  ('seed-home-quick_links','quick_links',NULL,'Quick links',NULL,'{"items":[{"title":"Admissions","description":"Classes, process and enquiries","href":"/admissions"},{"title":"School calendar","description":"Upcoming school events","href":"/events"}]}'::jsonb,NULL,NULL,true,20,NOW(),NOW()),
  ('seed-home-about','about','01 / About the school',NULL,NULL,'{"useSchoolAbout":true}'::jsonb,'Read more about our school','/about',true,30,NOW(),NOW()),
  ('seed-home-principal','principal','Administration / Principal''s message','A school is built on *relationships.*',NULL,NULL,'Read the Principal''s Desk','/about/principal-message',true,40,NOW(),NOW()),
  ('seed-home-leadership','leadership','Leadership & Management',NULL,NULL,NULL,NULL,NULL,true,50,NOW(),NOW()),
  ('seed-home-academics','academics','02 / Academic journey','Learning that builds *strong foundations.*','Explore each stage of the learning journey.','{"items":[{"title":"Primary","description":"A supportive beginning where foundational skills, wonder and confidence grow together."},{"title":"Middle School","description":"A thoughtful stage with space to question, collaborate and discover new interests."},{"title":"Secondary","description":"Focused learning and steady guidance for academic direction and personal growth."},{"title":"Senior Secondary","description":"Purposeful preparation for higher education, future pathways and responsible citizenship."}]}'::jsonb,'Explore','/academics',true,60,NOW(),NOW()),
  ('seed-home-school_life','school_life','03 / School life','A school life with *purpose.*','The experiences that help students feel known, capable, connected and ready for what comes next.','{"items":[{"title":"Learning & Academics","description":"Supportive teaching and meaningful learning experiences that encourage steady growth.","href":"/academics"},{"title":"Character & Values","description":"Everyday opportunities to practise empathy, integrity, discipline and responsibility.","href":"/about/vision-mission"},{"title":"Sports & Activities","description":"Co-curricular opportunities that build teamwork, resilience and joyful confidence.","href":"/academics/sports"},{"title":"Creativity & Innovation","description":"Space for imagination, creative expression and thoughtful problem-solving.","href":"/academics/co-curricular-activities"}]}'::jsonb,NULL,NULL,true,70,NOW(),NOW()),
  ('seed-home-facilities','facilities','Campus facilities','Facilities that support *learning.*','Spaces and services available to our students.',NULL,'View facilities','/academics/facilities',false,80,NOW(),NOW()),
  ('seed-home-achievements','achievements','Achievements','Proud *moments.*','Recent achievements of our students and school.',NULL,'View achievements','/achievements',false,90,NOW(),NOW()),
  ('seed-home-notices','notices','04 / News & notices','Stay close to *school life.*',NULL,NULL,'View notices','/news/notices',true,100,NOW(),NOW()),
  ('seed-home-events','events','05 / Upcoming events','Make room for *memories.*','Published upcoming school events.',NULL,'View all events','/events',true,110,NOW(),NOW()),
  ('seed-home-gallery','gallery','07 / Photo gallery','A glimpse of *our world.*','Moments, activities, and memories from across our school campus and community.',NULL,'View gallery','/gallery',true,120,NOW(),NOW()),
  ('seed-home-admissions','admissions','08 / Admissions','Admissions *information.*','Admission information will be provided by the school.','{"secondaryCtaLabel":"Submit an enquiry","secondaryCtaHref":"/admissions#enquiry"}'::jsonb,'Admission information','/admissions',true,130,NOW(),NOW()),
  ('seed-home-contact','contact','09 / Find us','Come and see *for yourself.*',NULL,NULL,NULL,NULL,true,140,NOW(),NOW())
) AS v WHERE NOT EXISTS (SELECT 1 FROM "HomeSection");

INSERT INTO "AcademicSection" ("id","key","title","summary","body","sortOrder","status","createdAt","updatedAt") VALUES
  ('seed-academic-overview','overview','Learning with purpose and possibility.','The academic journey at St. Thomas English School, Ruabandha, Bhilai, is shaped around strong foundations, thoughtful guidance and the development of each learner.','### Introduction to academic learning
Learning is approached as an active process of asking questions, building understanding and applying knowledge with care.

### Student development
Academic growth sits alongside confidence, communication, independence and the ability to work with others.

### Learning approach
Lessons and learning experiences encourage participation, reflection and steady progress.',10,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-classes','classes','Classes and learning stages.','The class structure of the school, from the early years to senior secondary.','### Primary School
A supportive stage for foundational learning, curiosity and confidence.

### Middle School
A stage for exploration, growing independence and deeper connections between ideas.

### Secondary School
Focused learning, guidance and opportunities to develop academic direction.

### Senior Secondary
A purposeful stage for preparation, reflection and future pathways.',20,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-curriculum','curriculum','A curriculum for connected learning.','A curriculum focused on understanding, application and the development of thoughtful learners.','### Learning objectives
Clear, age-appropriate objectives help students understand what they are learning and why it matters.

### Conceptual learning
Students build connected understanding instead of approaching ideas as isolated facts.

### Critical thinking
Questioning, reasoning and reflection help learners examine ideas from more than one perspective.

### Practical application
Projects, examples and activities connect classroom learning with everyday contexts.',30,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-subjects','subjects','Subjects that open up the world.','Subject areas offered across the school.','### Languages
Language learning supports communication, expression, reading and thoughtful interpretation.

### Mathematics
Mathematical learning develops fluency, reasoning and confidence with problems.

### Science
Science invites observation, questioning, investigation and evidence-based thinking.

### Social Sciences
Learners explore people, communities, places, time and the world around them.

### Computer / Technology
Technology learning supports digital awareness, creativity and responsible participation.

### Arts
Creative experiences make space for imagination, expression and different ways of seeing.

### Physical Education
Movement and physical activity support wellbeing, coordination and teamwork.',40,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-teaching-methodology','teaching-methodology','Teaching that keeps learners involved.','How teaching and learning happen in our classrooms.','### Student-centred learning
Learning experiences recognise students as active participants in the classroom.

### Activity-based learning
Activities give students opportunities to practise, create, discuss and reflect.

### Conceptual understanding
Teachers focus on meaningful understanding and connections between ideas.

### Classroom interaction
Questions, dialogue and collaboration make learning more visible and engaging.

### Individual development
Learning leaves room for different strengths, interests, pace and support needs.',50,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-examination-system','examination-system','Examination and assessment.','How student learning is assessed and reported.','### Periodic assessments
Add details of periodic tests, classwork and other assessment points.

### Term examinations
Add the official term examination schedule and policy.

### Progress reporting
Explain how progress is shared with students and families.',60,'DRAFT'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-co-curricular-activities','co-curricular-activities','Learning beyond the timetable.','Activities that help students discover interests and build confidence.','### Arts & Creativity
Creative opportunities support expression, imagination and confidence.

### Literary activities
Reading, writing, speaking and discussion give students a voice.

### Cultural activities
Shared cultural experiences encourage participation and appreciation.

### Student participation
Students are encouraged to take part, collaborate and reflect on their experiences.',70,'PUBLISHED'::"PublicationStatus",NOW(),NOW()),
  ('seed-academic-school-timings','school-timings','School timings.','Daily school and office timings.','Add the official school timings here (for example, class timings by section and office hours).',80,'DRAFT'::"PublicationStatus",NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "AcademicSection" ("id","key","title","summary","body","sortOrder","status","createdAt","updatedAt")
SELECT 'seed-academic-programs', 'programs', 'Academic programs', 'Programs offered at the school.',
  string_agg('### ' || (p->>'name') || E'\n' || COALESCE(p->>'description', ''), E'\n\n'), 15, 'PUBLISHED'::"PublicationStatus", NOW(), NOW()
FROM "SchoolSetting", jsonb_array_elements(COALESCE("extraSettings"->'academicPrograms', '[]'::jsonb)) AS p
WHERE "id" = 'school'
HAVING count(*) > 0
ON CONFLICT ("key") DO NOTHING;

UPDATE "SchoolSetting" SET "tagline" = 'School of Learning & Character' WHERE "id" = 'school' AND "tagline" IS NULL;
UPDATE "SchoolSetting" SET "footerText" = 'Learning with purpose. Growing with character.' WHERE "id" = 'school' AND "footerText" IS NULL;
UPDATE "SchoolSetting" SET "seoDescription" = 'Official website of St. Thomas English School, Ruabandha, Bhilai, Chhattisgarh.' WHERE "id" = 'school' AND "seoDescription" IS NULL;
