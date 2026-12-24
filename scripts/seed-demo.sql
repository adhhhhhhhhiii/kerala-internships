-- =====================================================================
-- seed-demo.sql
-- Demo data so search/filters can be tested immediately.
--
-- PREREQUISITE: register a company account through the app first
-- (Sign up -> Company) using the email below, then run this script in
-- the Supabase SQL Editor. It approves the company and creates a
-- dozen internship posts across Kerala. Safe to re-run (idempotent).
-- =====================================================================

with owner as (
  select id from auth.users where email = 'demo@company.com'
),
company as (
  insert into public.companies
    (owner_user_id, name, description, website, district, tech_park, status)
  select
    owner.id,
    'Infolabs Technologies',
    'A Kochi-based software company building web and mobile products for startups across India. We host interns on real client projects with a dedicated mentor.',
    'https://example.com',
    'Ernakulam',
    'Infopark',
    'approved'
  from owner
  on conflict (owner_user_id) do update set name = excluded.name
  returning id
)
insert into public.internships
  (company_id, title, description, skills, district, tech_park, mode,
   duration_weeks, payment_type, amount, apply_by)
select
  company.id, v.title, v.description, v.skills, v.district, v.tech_park, v.mode,
  v.duration_weeks, v.payment_type, v.amount, v.apply_by::date
from company
cross join (values
  ('Frontend Developer Intern', 'Work with our React team to build customer-facing dashboards. You will ship code to production under mentorship.', 'React, TypeScript, Tailwind CSS', 'Ernakulam', 'Infopark', 'onsite', 8, 'stipend', 8000, '2027-01-31'),
  ('Backend Developer Intern', 'Build REST APIs in Node.js and PostgreSQL for a logistics platform. Includes code reviews and testing practices.', 'Node.js, PostgreSQL, REST APIs', 'Ernakulam', 'Infopark', 'hybrid', 12, 'stipend', 10000, '2027-02-15'),
  ('Full Stack Intern', 'Join a small product team and work across our Next.js frontend and Node backend on a live SaaS product.', 'Next.js, TypeScript, PostgreSQL', 'Ernakulam', null, 'remote', 10, 'stipend', 7000, '2027-01-20'),
  ('UI/UX Design Intern', 'Design screens and prototypes for mobile apps in Figma, work closely with developers during handoff.', 'Figma, UI Design, Prototyping', 'Ernakulam', 'StartUp Village', 'onsite', 6, 'stipend', 5000, '2027-02-01'),
  ('Data Science Intern', 'Analyse real datasets, build dashboards and assist our analytics team with model evaluation.', 'Python, Pandas, Machine Learning', 'Thiruvananthapuram', 'Technopark', 'onsite', 12, 'stipend', 9000, '2027-01-25'),
  ('Mobile Developer Intern', 'Build Android features in Kotlin for a consumer app with 50k+ downloads.', 'Kotlin, Android, Git', 'Thiruvananthapuram', 'Technopark', 'hybrid', 8, 'stipend', 8000, '2027-02-10'),
  ('QA Automation Intern', 'Write and maintain Selenium test suites for a banking client project.', 'Selenium, Java, Testing', 'Kozhikode', 'Cyberpark', 'onsite', 6, 'stipend', 5000, '2027-01-30'),
  ('Web Development Intern', 'Learn-on-the-job internship: build marketing sites and small web apps with our WordPress and custom code team.', 'HTML, CSS, JavaScript, WordPress', 'Kozhikode', null, 'remote', 4, 'free', null, '2027-03-01'),
  ('Cloud & DevOps Intern', 'Assist with AWS infrastructure, CI pipelines and monitoring for production services.', 'AWS, Docker, Linux', 'Kottayam', null, 'hybrid', 12, 'stipend', 7500, '2027-02-20'),
  ('AI/ML Engineering Intern', 'Work on LLM-powered features: prompt evaluation, retrieval pipelines and Python tooling.', 'Python, LLMs, FastAPI', 'Thrissur', null, 'remote', 10, 'stipend', 10000, '2027-02-05'),
  ('Digital Marketing Intern', 'Support SEO, content and analytics for technology clients. Great for students exploring a marketing career.', 'SEO, Content Writing, Analytics', 'Malappuram', null, 'onsite', 4, 'student_pays', 2500, '2027-03-15'),
  ('Networking Intern', 'Assist the IT team with network setup, documentation and basic troubleshooting for office sites.', 'Networking, Linux, Troubleshooting', 'Palakkad', null, 'onsite', 6, 'free', null, '2027-02-28')
) as v(title, description, skills, district, tech_park, mode,
      duration_weeks, payment_type, amount, apply_by)
where not exists (
  select 1 from public.internships where company_id = company.id
);
