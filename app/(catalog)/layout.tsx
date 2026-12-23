import { signOut } from "@/app/sign-in/actions";
import { Mark } from "@/components/icons";
import { Link } from "@/components/link";
import { getViewer } from "@/lib/viewer";

export default async function CatalogLayout({ children }: LayoutProps<"/">) {
  const viewer = await getViewer();
  return (
    <>
      <a
        href="#content"
        className="button button-primary absolute top-1 left-4 z-10 not-focus:sr-only"
      >
        Zum Inhalt
      </a>
      <header className="bg-ink text-paper [&_:focus-visible]:outline-gold">
        <div className="mx-auto flex min-h-14 max-w-[90rem] items-center gap-6 px-4 max-[22rem]:gap-3 lg:px-8">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-semibold">
            <Mark />
            Teilekatalog
          </Link>
          {viewer?.role === "editor" && (
            <Link href="/parts/new" className="flex min-h-11 items-center hover:underline">
              Neues Teil
            </Link>
          )}
          <form action={signOut} className="ml-auto flex items-center gap-6">
            <span className="text-line max-sm:sr-only">Angemeldet als {viewer?.name}</span>
            <button type="submit" className="min-h-11 cursor-pointer hover:underline">
              Abmelden
            </button>
          </form>
        </div>
      </header>
      <main id="content" className="mx-auto max-w-[90rem] px-4 py-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </>
  );
}
