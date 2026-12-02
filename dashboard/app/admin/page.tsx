import { AppBar, SiteFooter } from "@/components/ui";
import Console from "@/components/Console";

export const metadata = { title: "Shadow AI Guard: Admin Console" };

export default function AdminPage() {
  return (
    <>
      <AppBar title="Admin Console" current="admin" />
      <main id="main" className="wrap"><Console /></main>
      <SiteFooter />
    </>
  );
}
