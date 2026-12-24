-- 0010_unique_active_submission_domain.sql
-- Prevents concurrent duplicate active submissions by the same founder for the same canonical domain.
-- Intentionally excludes 'draft' so expired MCP drafts never lock out founders.
-- Intentionally excludes 'rejected', 'published', 'suspended', and 'archived' so resubmissions remain possible.

-- Pre-migration guard: fail loudly if conflicting active rows already exist.
do $$
declare
  conflict_count integer;
begin
  select count(*) into conflict_count
  from (
    select 1
    from public.product_submissions
    where status in ('pending', 'under_review', 'changes_requested')
      and nullif(
        lower(regexp_replace(
          btrim(submitted_payload->>'canonicalDomain'),
          '^www\.',
          '',
          'i'
        )),
        ''
      ) is not null
    group by
      submitted_by,
      lower(regexp_replace(
        btrim(submitted_payload->>'canonicalDomain'),
        '^www\.',
        '',
        'i'
      ))
    having count(*) > 1
  ) conflicts;

  if conflict_count > 0 then
    raise exception
      'Cannot create unique active submission index: % duplicate (submitted_by, canonicalDomain) group(s) exist. Resolve conflicts first using the Stage E1 audit query.',
      conflict_count;
  end if;
end $$;

create unique index if not exists idx_product_submissions_unique_active_domain
  on public.product_submissions (
    submitted_by,
    lower(regexp_replace(
      btrim(submitted_payload->>'canonicalDomain'),
      '^www\.',
      '',
      'i'
    ))
  )
  where status in ('pending', 'under_review', 'changes_requested')
    and nullif(
      lower(regexp_replace(
        btrim(submitted_payload->>'canonicalDomain'),
        '^www\.',
        '',
        'i'
      )),
      ''
    ) is not null;
