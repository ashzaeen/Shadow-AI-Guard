import { AppBar, SiteFooter } from "@/components/ui";
import DemoChat from "@/components/DemoChat";

export const metadata = { title: "Shadow AI Guard: Live Demo" };

export default function DemoPage() {
  return (
    <>
      <AppBar title="Live Demo" current="demo" />
      <main id="main" className="wrap"><DemoChat /></main>
      <SiteFooter />
    </>
  );
}
