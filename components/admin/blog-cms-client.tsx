"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import {
  createBlogPostServerAction,
  deleteBlogPostServerAction,
  importStarterBlogPostsServerAction,
  toggleBlogPostPublishServerAction,
  updateBlogPostServerAction,
} from "@/app/admin/blog/actions";
import {
  estimateBlogReadingTime,
  slugifyBlogTitle,
} from "@/modules/blog/helpers";
import type {
  AdminBlogPostRow,
  BlogPostInput,
} from "@/modules/blog/service";
import type {
  BlogArticleSection,
  BlogCompanyProfile,
  BlogFaqItem,
} from "@/modules/blog/types";

interface SectionDraft {
  id: string;
  heading: string;
  paragraphsText: string;
  ctaText: string;
}

interface CompanyDraft {
  id: string;
  name: string;
  categoryLabel: string;
  websiteUrl: string;
  internalProductPath: string;
  paragraphsText: string;
}

interface EditorState {
  id: string | null;
  title: string;
  slug: string;
  slugManuallyEdited: boolean;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywordsText: string;
  category: string;
  author: string;
  readingTimeMinutes: number;
  coverImageUrl: string;
  coverImageAlt: string;
  publishedAt: string;
  isPublished: boolean;
  introText: string;
  sections: SectionDraft[];
  companies: CompanyDraft[];
  faqs: BlogFaqItem[];
  editorialNote: string;
}

const DEFAULT_COVER = "/images/blog/nigerian-tech-startups-cover.svg";

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function createEmptyEditorState(): EditorState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: null,
    title: "",
    slug: "",
    slugManuallyEdited: false,
    seoTitle: "",
    metaDescription: "",
    focusKeyword: "",
    keywordsText: "",
    category: "Ecosystem Guide",
    author: "NaijaDirectory Editorial",
    readingTimeMinutes: 5,
    coverImageUrl: DEFAULT_COVER,
    coverImageAlt: "",
    publishedAt: today,
    isPublished: false,
    introText: "",
    sections: [
      {
        id: "section-1",
        heading: "",
        paragraphsText: "",
        ctaText: "",
      },
    ],
    companies: [],
    faqs: [],
    editorialNote:
      "Editorial note: Product availability, features, and pricing can change. Always verify details on each product's official website.",
  };
}

function rowToEditorState(row: AdminBlogPostRow): EditorState {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    slugManuallyEdited: true,
    seoTitle: row.seo_title,
    metaDescription: row.meta_description,
    focusKeyword: row.focus_keyword || "",
    keywordsText: (row.keywords ?? []).join(", "),
    category: row.category || "Ecosystem Guide",
    author: row.author || "NaijaDirectory Editorial",
    readingTimeMinutes: row.reading_time_minutes || 5,
    coverImageUrl: row.cover_image_url || DEFAULT_COVER,
    coverImageAlt: row.cover_image_alt || "",
    publishedAt: row.published_at || new Date().toISOString().slice(0, 10),
    isPublished: Boolean(row.is_published),
    introText: (row.intro_paragraphs ?? []).join("\n\n"),
    sections: (row.sections ?? []).map((s: BlogArticleSection, idx: number) => ({
      id: s.id || `section-${idx + 1}`,
      heading: s.heading || "",
      paragraphsText: (s.paragraphs ?? []).join("\n\n"),
      ctaText: s.ctaText || "",
    })),
    companies: (row.companies ?? []).map(
      (c: BlogCompanyProfile, idx: number) => ({
        id: c.id || `company-${idx + 1}`,
        name: c.name || "",
        categoryLabel: c.categoryLabel || "",
        websiteUrl: c.websiteUrl || "",
        internalProductPath: c.internalProductPath || "",
        paragraphsText: (c.paragraphs ?? []).join("\n\n"),
      })
    ),
    faqs: (row.faqs ?? []).map((f: BlogFaqItem) => ({
      question: f.question || "",
      answer: f.answer || "",
    })),
    editorialNote: row.editorial_note || "",
  };
}

export function BlogCmsClient({
  initialPosts,
}: {
  initialPosts: AdminBlogPostRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [posts, setPosts] = React.useState<AdminBlogPostRow[]>(initialPosts);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "published" | "draft"
  >("all");
  const [editor, setEditor] = React.useState<EditorState | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<AdminBlogPostRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    setPosts(initialPosts);
  }, [initialPosts]);

  const filteredPosts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter === "published" && !post.is_published) return false;
      if (statusFilter === "draft" && post.is_published) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter]);

  const handleTitleChange = (value: string) => {
    setEditor((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        title: value,
        slug: prev.slugManuallyEdited ? prev.slug : slugifyBlogTitle(value),
        seoTitle: prev.seoTitle === prev.title || !prev.seoTitle ? value : prev.seoTitle,
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;

    const introParagraphs = splitParagraphs(editor.introText);
    const sections: BlogArticleSection[] = editor.sections
      .filter((s) => s.heading.trim().length > 0)
      .map((s, idx) => ({
        id: slugifyBlogTitle(s.heading) || s.id || `section-${idx + 1}`,
        heading: s.heading.trim(),
        paragraphs: splitParagraphs(s.paragraphsText),
        ...(s.ctaText.trim() ? { ctaText: s.ctaText.trim() } : {}),
      }));

    const companies: BlogCompanyProfile[] = editor.companies
      .filter((c) => c.name.trim().length > 0 && c.websiteUrl.trim().length > 0)
      .map((c, idx) => ({
        rank: idx + 1,
        id: slugifyBlogTitle(c.name) || c.id || `company-${idx + 1}`,
        name: c.name.trim(),
        categoryLabel: c.categoryLabel.trim() || "Tech Product",
        websiteUrl: c.websiteUrl.trim(),
        paragraphs: splitParagraphs(c.paragraphsText).length
          ? splitParagraphs(c.paragraphsText)
          : [c.name.trim()],
        ...(c.internalProductPath.trim()
          ? { internalProductPath: c.internalProductPath.trim() }
          : {}),
      }));

    const faqs: BlogFaqItem[] = editor.faqs
      .filter((f) => f.question.trim().length > 0 && f.answer.trim().length > 0)
      .map((f) => ({
        question: f.question.trim(),
        answer: f.answer.trim(),
      }));

    const keywords = editor.keywordsText
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    const payload: BlogPostInput = {
      slug: editor.slug.trim(),
      title: editor.title.trim(),
      seoTitle: (editor.seoTitle || editor.title).trim(),
      metaDescription: editor.metaDescription.trim(),
      focusKeyword: editor.focusKeyword.trim(),
      keywords,
      category: editor.category.trim(),
      author: editor.author.trim(),
      readingTimeMinutes:
        Number(editor.readingTimeMinutes) ||
        estimateBlogReadingTime({
          title: editor.title,
          introParagraphs,
          sections,
          companies,
          faqs,
        }),
      coverImageUrl: editor.coverImageUrl.trim() || DEFAULT_COVER,
      coverImageAlt: (editor.coverImageAlt || editor.title).trim(),
      introParagraphs,
      companies,
      sections,
      faqs,
      editorialNote: editor.editorialNote.trim(),
      isPublished: editor.isPublished,
      publishedAt: editor.publishedAt,
    };

    setSaving(true);
    try {
      const res = editor.id
        ? await updateBlogPostServerAction({ id: editor.id, input: payload })
        : await createBlogPostServerAction(payload);

      if (!res.ok) {
        toast({
          title: "Could not save blog post",
          description: res.error,
          variant: "error",
        });
        return;
      }

      toast({
        title: editor.id ? "Blog post updated" : "Blog post created",
        description: editor.isPublished
          ? "Article is live at /blog/" + payload.slug
          : "Saved as draft.",
        variant: "success",
      });
      setEditor(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (post: AdminBlogPostRow) => {
    const res = await toggleBlogPostPublishServerAction({
      id: post.id,
      slug: post.slug,
      isPublished: !post.is_published,
    });
    if (!res.ok) {
      toast({ title: "Update failed", description: res.error, variant: "error" });
      return;
    }
    toast({
      title: !post.is_published ? "Article published" : "Moved to drafts",
      variant: "success",
    });
    router.refresh();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteBlogPostServerAction({
        id: deleteTarget.id,
        slug: deleteTarget.slug,
      });
      if (!res.ok) {
        toast({ title: "Delete failed", description: res.error, variant: "error" });
        return;
      }
      toast({ title: "Blog post deleted", variant: "success" });
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const handleImportStarter = async () => {
    setImporting(true);
    try {
      const res = await importStarterBlogPostsServerAction();
      if (!res.ok) {
        toast({ title: "Import failed", description: res.error, variant: "error" });
        return;
      }
      toast({
        title:
          res.importedCount > 0
            ? `Imported ${res.importedCount} starter article`
            : "Starter article already in CMS",
        variant: "success",
      });
      router.refresh();
    } finally {
      setImporting(false);
    }
  };

  if (editor) {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setEditor(null)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to all posts
          </Button>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer rounded-full border border-border-subtle bg-surface px-3.5 py-2">
              <input
                type="checkbox"
                checked={editor.isPublished}
                onChange={(e) =>
                  setEditor({ ...editor, isPublished: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Publish immediately
            </label>

            <Button type="submit" disabled={saving}>
              <Save className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              {saving
                ? "Saving..."
                : editor.id
                  ? "Save Changes"
                  : "Create Article"}
            </Button>
          </div>
        </div>

        {/* Core Metadata */}
        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-ink">
            Article Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Article Title
              </label>
              <Input
                value={editor.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Top 10 Nigerian Fintech APIs for Builders in 2027"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                URL Slug (/blog/...)
              </label>
              <Input
                value={editor.slug}
                onChange={(e) =>
                  setEditor({
                    ...editor,
                    slug: slugifyBlogTitle(e.target.value),
                    slugManuallyEdited: true,
                  })
                }
                placeholder="nigerian-fintech-apis-2027"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Category
              </label>
              <Input
                value={editor.category}
                onChange={(e) =>
                  setEditor({ ...editor, category: e.target.value })
                }
                placeholder="Ecosystem Guide"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Author
              </label>
              <Input
                value={editor.author}
                onChange={(e) =>
                  setEditor({ ...editor, author: e.target.value })
                }
                placeholder="NaijaDirectory Editorial"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Publish Date
                </label>
                <Input
                  type="date"
                  value={editor.publishedAt}
                  onChange={(e) =>
                    setEditor({ ...editor, publishedAt: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Read Time (min)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={editor.readingTimeMinutes}
                  onChange={(e) =>
                    setEditor({
                      ...editor,
                      readingTimeMinutes: Number(e.target.value) || 1,
                    })
                  }
                  required
                />
              </div>
            </div>
          </div>
        </Card>

        {/* SEO & Cover */}
        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-ink">
            SEO &amp; Cover Image
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                SEO Title
              </label>
              <Input
                value={editor.seoTitle}
                onChange={(e) =>
                  setEditor({ ...editor, seoTitle: e.target.value })
                }
                placeholder="Title shown in search results"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Focus Keyword
              </label>
              <Input
                value={editor.focusKeyword}
                onChange={(e) =>
                  setEditor({ ...editor, focusKeyword: e.target.value })
                }
                placeholder="Nigerian tech startups"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Meta Description
              </label>
              <textarea
                value={editor.metaDescription}
                onChange={(e) =>
                  setEditor({ ...editor, metaDescription: e.target.value })
                }
                rows={2}
                placeholder="Concise summary for search engines and blog index cards (120-160 characters recommended)."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Keywords (comma-separated)
              </label>
              <Input
                value={editor.keywordsText}
                onChange={(e) =>
                  setEditor({ ...editor, keywordsText: e.target.value })
                }
                placeholder="Nigerian SaaS, fintech APIs, Paystack"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Cover Image URL
              </label>
              <Input
                value={editor.coverImageUrl}
                onChange={(e) =>
                  setEditor({ ...editor, coverImageUrl: e.target.value })
                }
                placeholder="/images/blog/nigerian-tech-startups-cover.svg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Cover Image Alt Text
              </label>
              <Input
                value={editor.coverImageAlt}
                onChange={(e) =>
                  setEditor({ ...editor, coverImageAlt: e.target.value })
                }
                placeholder="Descriptive alt text for accessibility and SEO"
              />
            </div>
          </div>
        </Card>

        {/* Intro Paragraphs */}
        <Card className="p-5 sm:p-6 space-y-3">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Introduction
            </h2>
            <p className="text-xs text-ink-muted">
              Separate paragraphs with a blank line.
            </p>
          </div>
          <textarea
            value={editor.introText}
            onChange={(e) =>
              setEditor({ ...editor, introText: e.target.value })
            }
            rows={5}
            placeholder="Write the opening paragraphs of your article..."
            className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
            required
          />
        </Card>

        {/* Article Sections */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Article Sections
              </h2>
              <p className="text-xs text-ink-muted">
                Structured headings and body copy (automatically added to the Table of Contents).
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setEditor({
                  ...editor,
                  sections: [
                    ...editor.sections,
                    {
                      id: `section-${editor.sections.length + 1}`,
                      heading: "",
                      paragraphsText: "",
                      ctaText: "",
                    },
                  ],
                })
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Add Section
            </Button>
          </div>

          <div className="space-y-4">
            {editor.sections.map((section, idx) => (
              <div
                key={section.id + "-" + idx}
                className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-deep">
                    Section {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditor({
                        ...editor,
                        sections: editor.sections.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <Input
                  value={section.heading}
                  onChange={(e) => {
                    const next = [...editor.sections];
                    next[idx] = { ...section, heading: e.target.value };
                    setEditor({ ...editor, sections: next });
                  }}
                  placeholder="Section heading"
                />

                <textarea
                  value={section.paragraphsText}
                  onChange={(e) => {
                    const next = [...editor.sections];
                    next[idx] = { ...section, paragraphsText: e.target.value };
                    setEditor({ ...editor, sections: next });
                  }}
                  rows={4}
                  placeholder="Section paragraphs (separate with a blank line)"
                  className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
                />

                <Input
                  value={section.ctaText}
                  onChange={(e) => {
                    const next = [...editor.sections];
                    next[idx] = { ...section, ctaText: e.target.value };
                    setEditor({ ...editor, sections: next });
                  }}
                  placeholder="Optional callout / CTA text at end of section"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Featured Products / Companies */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Featured Products / Startups (Optional)
              </h2>
              <p className="text-xs text-ink-muted">
                Ranked spotlight cards with website links and optional directory links.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setEditor({
                  ...editor,
                  companies: [
                    ...editor.companies,
                    {
                      id: `company-${editor.companies.length + 1}`,
                      name: "",
                      categoryLabel: "",
                      websiteUrl: "",
                      internalProductPath: "",
                      paragraphsText: "",
                    },
                  ],
                })
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Add Spotlight
            </Button>
          </div>

          {editor.companies.length > 0 && (
            <div className="space-y-4">
              {editor.companies.map((company, idx) => (
                <div
                  key={company.id + "-" + idx}
                  className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-deep">
                      #{idx + 1} Spotlight
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditor({
                          ...editor,
                          companies: editor.companies.filter((_, i) => i !== idx),
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      value={company.name}
                      onChange={(e) => {
                        const next = [...editor.companies];
                        next[idx] = { ...company, name: e.target.value };
                        setEditor({ ...editor, companies: next });
                      }}
                      placeholder="Product / Startup Name"
                    />
                    <Input
                      value={company.categoryLabel}
                      onChange={(e) => {
                        const next = [...editor.companies];
                        next[idx] = { ...company, categoryLabel: e.target.value };
                        setEditor({ ...editor, companies: next });
                      }}
                      placeholder="Category Label (e.g. Fintech & Payments)"
                    />
                    <Input
                      value={company.websiteUrl}
                      onChange={(e) => {
                        const next = [...editor.companies];
                        next[idx] = { ...company, websiteUrl: e.target.value };
                        setEditor({ ...editor, companies: next });
                      }}
                      placeholder="https://example.com"
                    />
                    <Input
                      value={company.internalProductPath}
                      onChange={(e) => {
                        const next = [...editor.companies];
                        next[idx] = {
                          ...company,
                          internalProductPath: e.target.value,
                        };
                        setEditor({ ...editor, companies: next });
                      }}
                      placeholder="Optional /products/slug"
                    />
                  </div>

                  <textarea
                    value={company.paragraphsText}
                    onChange={(e) => {
                      const next = [...editor.companies];
                      next[idx] = { ...company, paragraphsText: e.target.value };
                      setEditor({ ...editor, companies: next });
                    }}
                    rows={3}
                    placeholder="Spotlight description paragraphs (separate with a blank line)"
                    className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* FAQs & Editorial Note */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                FAQs &amp; Editorial Note (Optional)
              </h2>
              <p className="text-xs text-ink-muted">
                FAQs automatically generate FAQPage structured data for SEO.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setEditor({
                  ...editor,
                  faqs: [...editor.faqs, { question: "", answer: "" }],
                })
              }
            >
              <Plus className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Add FAQ
            </Button>
          </div>

          {editor.faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-deep">
                  FAQ {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditor({
                      ...editor,
                      faqs: editor.faqs.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <Input
                value={faq.question}
                onChange={(e) => {
                  const next = [...editor.faqs];
                  next[idx] = { ...faq, question: e.target.value };
                  setEditor({ ...editor, faqs: next });
                }}
                placeholder="Question"
              />
              <textarea
                value={faq.answer}
                onChange={(e) => {
                  const next = [...editor.faqs];
                  next[idx] = { ...faq, answer: e.target.value };
                  setEditor({ ...editor, faqs: next });
                }}
                rows={2}
                placeholder="Answer"
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Editorial Note
            </label>
            <Input
              value={editor.editorialNote}
              onChange={(e) =>
                setEditor({ ...editor, editorialNote: e.target.value })
              }
              placeholder="Optional note at the bottom of the article"
            />
          </div>
        </Card>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="pl-9"
            />
          </div>

          <div className="inline-flex rounded-full border border-border-subtle bg-surface p-1 text-xs">
            {(["all", "published", "draft"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={
                  statusFilter === tab
                    ? "rounded-full bg-emerald-deep px-3 py-1 font-semibold text-white cursor-pointer capitalize"
                    : "rounded-full px-3 py-1 font-medium text-ink-muted hover:text-ink cursor-pointer capitalize"
                }
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleImportStarter}
            disabled={importing}
          >
            <Download className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            {importing ? "Importing..." : "Import Starter Article"}
          </Button>
          <Button
            type="button"
            onClick={() => setEditor(createEmptyEditorState())}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            New Blog Post
          </Button>
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-deep border border-emerald-border">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-base font-bold text-ink">
            {posts.length === 0
              ? "No CMS blog posts in database yet"
              : "No matching blog posts"}
          </h2>
          <p className="mx-auto max-w-md text-xs text-ink-muted leading-relaxed">
            Create a new article from scratch or import the built-in starter
            article to edit and manage it directly from this dashboard.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <Card
              key={post.id}
              className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={post.is_published ? "emerald" : "default"}>
                    {post.is_published ? "Published" : "Draft"}
                  </Badge>
                  <span className="text-xs font-medium text-emerald-deep">
                    {post.category}
                  </span>
                  <span className="text-xs text-ink-muted">·</span>
                  <span className="font-mono text-xs text-ink-muted">
                    {post.published_at}
                  </span>
                </div>
                <h2 className="font-display text-base font-bold text-ink truncate">
                  {post.title}
                </h2>
                <p className="font-mono text-xs text-ink-muted truncate">
                  /blog/{post.slug}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {post.is_published && (
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                  >
                    View
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleTogglePublish(post)}
                >
                  {post.is_published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      Unpublish
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      Publish
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditor(rowToEditorState(post))}
                >
                  <Pencil className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(post)}
                  aria-label={`Delete ${post.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete blog post?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" (/blog/${deleteTarget.slug}).`
            : ""
        }
        confirmLabel="Delete Post"
        destructive
        isSubmitting={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
