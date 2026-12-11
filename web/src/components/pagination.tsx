import { buttonVariants } from "@/components/ui/button";
import { getPaginationPath } from "@/lib/router";

interface PaginationProps {
  page: number;
  totalPages: number;
}

export default function Pagination({ page, totalPages }: PaginationProps) {
  if (totalPages === 0) return null;

  const firstPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const lastPage = Math.min(totalPages, firstPage + 4);
  const pages = Array.from(
    { length: lastPage - firstPage + 1 },
    (_, index) => firstPage + index,
  );

  function pageLink(label: string, target: number, disabled = false) {
    const isNumber = /^\d+$/.test(label);
    const current = isNumber && target === page;
    const className = buttonVariants({
      variant: current ? "default" : "outline",
      size: "sm",
    });

    if (disabled) {
      return (
        <span key={label} aria-disabled="true" className={`${className} opacity-50`}>
          {label}
        </span>
      );
    }

    // Nanostores handles regular clicks; modified clicks keep browser behavior.
    return (
      <a key={label} href={getPaginationPath(target)} className={className}
        aria-label={isNumber ? `Page ${target}` : label}
        aria-current={current ? "page" : undefined}>
        {label}
      </a>
    );
  }

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      {pageLink("First", 1, page === 1)}
      {pageLink("Previous", page - 1, page === 1)}
      {pages.map((value) => pageLink(String(value), value))}
      {pageLink("Next", page + 1, page === totalPages)}
      {pageLink("Last", totalPages, page === totalPages)}
    </nav>
  );
}