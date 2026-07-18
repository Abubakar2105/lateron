import Sidebar from "@/features/project/components/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen w-full flex flex-col md:flex-row bg-[#09090B] text-zinc-300 overflow-hidden">
      <Sidebar />
      <main
        className="flex-1 min-h-0 md:h-full overflow-y-auto"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.04) transparent" }}
      >
        {children}
      </main>
    </div>
  );
}