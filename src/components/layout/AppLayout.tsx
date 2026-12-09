import React, { useState } from 'react';
import { TopographicContourBackdrop } from '../visuals/HydroVisuals';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex hydro-ambient-canvas text-[#142836] relative overflow-x-clip">
      <TopographicContourBackdrop />

      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <TopBar onOpenMobile={() => setMobileOpen(true)} />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
