-- Development seed data (clearly labelled for local/dev only)
-- Populates initial Nigerian SaaS & Digital Product categories and tags

insert into public.categories (name, slug, description, icon, is_active, sort_order)
values
  ('Fintech & Payments', 'fintech', 'Payment infrastructure, banking, lending, and treasury tools.', 'Wallet', true, 1),
  ('Developer Tools & APIs', 'developer-tools', 'APIs, SDKs, cloud infrastructure, and engineering utilities.', 'Terminal', true, 2),
  ('AI & Automation', 'ai-automation', 'AI-powered assistants, workflows, and vertical intelligence.', 'Sparkles', true, 3),
  ('EdTech & Learning', 'edtech', 'Digital classrooms, exam prep, and skill-building platforms.', 'GraduationCap', true, 4),
  ('HealthTech', 'healthtech', 'Telemedicine, clinic management, and diagnostic software.', 'HeartPulse', true, 5),
  ('PropTech & Housing', 'proptech', 'Real estate discovery, facility management, and rentals.', 'Building2', true, 6),
  ('Commerce & Retail', 'commerce', 'Storefronts, inventory, logistics, and B2B trade software.', 'ShoppingBag', true, 7),
  ('Productivity & Ops', 'productivity', 'HR, payroll, accounting, and team collaboration tools.', 'Layers', true, 8)
on conflict (slug) do nothing;

insert into public.tags (name, slug)
values
  ('SaaS', 'saas'),
  ('API', 'api'),
  ('Mobile App', 'mobile-app'),
  ('B2B', 'b2b'),
  ('Open Source', 'open-source'),
  ('AI-Powered', 'ai-powered'),
  ('Lagos', 'lagos'),
  ('Abuja', 'abuja'),
  ('Diaspora', 'diaspora')
on conflict (slug) do nothing;

