import { useQuery } from '@tanstack/react-query';
import { HelpCircle } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar.jsx';
import { FeatureStrip } from '@/components/landing/FeatureStrip.jsx';
import { OurTrainers } from '@/components/landing/OurTrainers.jsx';
import { SkillCategories } from '@/components/landing/SkillCategories.jsx';
import { PlatformStats } from '@/components/landing/PlatformStats.jsx';
import { BannerSlideshow } from '@/components/landing/BannerSlideshow.jsx';
import { LearningResources } from '@/components/landing/LearningResources.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { ScrollProgressBar } from '@/components/landing/ScrollProgressBar.jsx';
import { CrowdHero } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { SITE } from '@/config/site.js';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { apiClient } from '@/lib/api-client.js';
import { useSeo } from '@/hooks/useSeo.js';
import { StructuredData } from '@/components/seo/StructuredData.jsx';

export function HomePage() {
  useSeo({
    title: '',
    description:
      'Capacity Connect maps team competencies, identifies skill gaps through structured assessments, and recommends targeted courses to close them.',
    canonicalPath: '/',
    robots: 'index, follow',
  });
  const { user, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && !!user;
  const workspaceRoute = isAuthenticated ? getRoleHomeRoute(user.role) : ROUTES.REGISTER;

  const {
    data: landingStats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useQuery({
    queryKey: QUERY_KEYS.landingStats,
    queryFn: async () => {
      const res = await apiClient.get('/public/landing-stats');
      return res.data?.data || { skillCategories: [], metrics: null };
    },
    staleTime: 30 * 1000,
  });

  return (
    <div className="min-h-screen bg-surface text-ink">
      <StructuredData />
      <Navbar />
      <ScrollProgressBar />

      <main>
        {/* 1. Hero */}
        <div className="overflow-x-hidden">
          <CrowdHero
            primaryCtaLabel={isAuthenticated ? 'Go to workspace' : 'Get started'}
            primaryCtaTo={isAuthenticated ? workspaceRoute : ROUTES.REGISTER}
          />
        </div>

        {/* 2. Feature Highlights Strip */}
        <FeatureStrip />

        {/* 3. Live Trainer-Added Skill Categories */}
        <SkillCategories
          categories={landingStats?.skillCategories || []}
          isLoading={statsLoading}
          isError={statsError}
          onRetry={refetchStats}
          isAuthenticated={isAuthenticated}
          userRole={user?.role}
        />

        {/* 4. Dynamic Real-Time Platform Metrics */}
        <PlatformStats
          metrics={landingStats?.metrics}
          isLoading={statsLoading}
          isError={statsError}
          onRetry={refetchStats}
          isAuthenticated={isAuthenticated}
          workspaceRoute={workspaceRoute}
        />

        {/* 5. Admin-Managed Homepage Banner Slideshow */}
        <BannerSlideshow />

        {/* 6. Learning Resources */}
        <LearningResources
          isAuthenticated={isAuthenticated}
          userRole={user?.role}
          workspaceRoute={workspaceRoute}
        />

        {/* 7. Real-Time Meet Our Trainers */}
        <OurTrainers />
      </main>

      {/* 6. Footer */}
      <Footer isAuthenticated={isAuthenticated} userRole={user?.role} />

      {/* Floating Help Button */}
      <a
        href={SITE.supportEmail ? `mailto:${SITE.supportEmail}` : ROUTES.LOGIN}
        aria-label="Email support"
        title="Contact support"
        className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
      >
        <HelpCircle className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </a>
    </div>
  );
}
