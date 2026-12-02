import SetupWizard from "@/components/SetupWizard";
import { AppBar, SiteFooter } from "@/components/ui";

export const metadata = { title: "Shadow AI Guard: Setup Guide" };

export default function SetupPage() {
  return (
    <>
      <AppBar title="Setup Guide" current="setup" />
      <main id="main" className="wrap"><SetupWizard /></main>
      <SiteFooter />
    </>
  );
}
