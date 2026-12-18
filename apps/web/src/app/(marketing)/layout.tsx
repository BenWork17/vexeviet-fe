import { Suspense } from 'react';
import { Header } from '@/layouts/Header/Header';
import { Footer } from '@/layouts/Footer/Footer';
import { MobileBottomNav } from '@/layouts/MobileBottomNav';
import { VeXeVietAiChatbot } from '@/components/features/ai-chatbot';

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-1 flex-col pb-20 md:pb-0">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileBottomNav />
      <Suspense fallback={null}>
        <VeXeVietAiChatbot />
      </Suspense>
    </div>
  );
}
