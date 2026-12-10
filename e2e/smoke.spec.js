import { test, expect } from '@playwright/test';

test.describe('Capacity Connect E2E Production Build Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v1/auth/refresh', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: { message: 'Unauthenticated' } }),
      });
    });

    await page.route('**/api/v1/public/stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            skillCategories: [
              { id: 'cat1', name: 'Cloud Engineering', skills: ['Kubernetes', 'Terraform'] },
            ],
            metrics: {
              coursesPublished: 4,
              trainersActive: 2,
              assessmentsCompleted: 9,
              certificatesIssued: 5,
            },
          },
        }),
      });
    });

    await page.route('**/api/v1/banners', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { banners: [] } }),
      });
    });
  });

  test('renders homepage, external Test Series & Study Material links, and FeatureStrip icons', async ({
    page,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Find your skill gaps\. Close them\./i
    );

    // Navbar & Footer Test Series + Study Material external links
    const testSeriesLinks = page.getByRole('link', { name: 'Test Series' });
    await expect(testSeriesLinks).toHaveCount(2);
    for (const link of await testSeriesLinks.all()) {
      await expect(link).toHaveAttribute('href', 'https://test.sanfoundry.com/programming-tests/');
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    const studyMaterialLinks = page.getByRole('link', { name: 'Study Material' });
    await expect(studyMaterialLinks).toHaveCount(2);
    for (const link of await studyMaterialLinks.all()) {
      await expect(link).toHaveAttribute(
        'href',
        'https://github.com/EbookFoundation/free-programming-books/blob/main/courses/free-courses-hi.md'
      );
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    // FeatureStrip colorful Icons8 icons
    const highlights = page.getByRole('region', { name: 'Platform highlights' });
    for (const id of ['114332', 'f35ivmW8y15E', 'FRmT4wzNtrsH', 'FqwL2jwJCq2o']) {
      await expect(
        highlights.locator(`img[src="https://img.icons8.com/?size=100&id=${id}&format=png&color=000000"]`)
      ).toHaveCount(1);
    }

    expect(pageErrors).toEqual([]);
  });

  test('unroutes /app/competencies and redirects protected routes to login', async ({ page }) => {
    await page.goto('/app/competencies');
    await expect(page.getByText('No competencies defined yet')).toHaveCount(0);
    await expect(page.getByText('Competency & Gap Analysis')).toHaveCount(0);

    await page.goto('/trainee/overview');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('renders TraineeCoursePage without description ticks, with 5 offerings, and certificate template preview', async ({
    page,
  }) => {
    await page.route('**/api/v1/auth/refresh', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            accessToken: 'e2e-trainee-token',
            user: {
              id: 'u1',
              firstName: 'Asha',
              lastName: 'Rao',
              email: 'asha@example.com',
              role: 'trainee',
            },
          },
        }),
      });
    });

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            user: {
              id: 'u1',
              firstName: 'Asha',
              lastName: 'Rao',
              email: 'asha@example.com',
              role: 'trainee',
            },
          },
        }),
      });
    });

    await page.route('**/api/v1/trainee/streak', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { currentStreak: 2, activeToday: true } }),
      });
    });

    await page.route('**/api/v1/courses/applied-ai-engineering', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            course: {
              id: 'c1',
              slug: 'applied-ai-engineering',
              title: 'Applied AI Systems Engineering',
              description: 'Master end-to-end competency engineering.',
              aboutPoints: [{ title: 'Mentor-Led Learning', description: 'Guided sessions.' }],
              category: 'AI & Data',
              language: 'English',
              commencementDate: 'Open Enrollment',
              duration: 16,
              deliveryMode: 'Live + Recorded',
              certificationLabel: 'Verified',
              tools: ['Python', 'Docker'],
              testimonials: [],
              faqs: [],
            },
          },
        }),
      });
    });

    await page.route('**/api/v1/enrollments/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { enrollments: [] } }),
      });
    });

    await page.goto('/trainee/courses/applied-ai-engineering');

    await expect(
      page.locator('#overview').getByText('Master end-to-end competency engineering.')
    ).toBeVisible();
    await expect(page.getByText('Mentor-Led Learning')).toHaveCount(0);

    const offerings = page.locator('#offerings');
    await expect(offerings.locator('img')).toHaveCount(5);
    await expect(offerings).toContainText('Live Session');
    await expect(offerings).toContainText('Doubt Session');
    await expect(offerings).toContainText('Project Led Learning');
    await expect(offerings).toContainText('Stage Wise Assessment');
    await expect(offerings).toContainText('Certification');
    await expect(page.getByText('Complete Stack')).toHaveCount(0);

    const certPreview = page.getByTestId('get-certified-template-preview');
    await expect(certPreview).toBeVisible();
    await expect(certPreview).toContainText('Applied AI Systems Engineering');
    await expect(page.getByText('SAMPLE', { exact: true })).toHaveCount(0);
  });

  test('navigates to /about via Navbar and renders cleanly with zero horizontal overflow at 360px, 768px, and 1280px', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'About Us' }).click();
    await expect(page).toHaveURL(/\/about$/);

    await expect(page.getByRole('heading', { name: /our mission/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /our vision/i })).toBeVisible();
    await expect(page.getByText('Ashwani Kumar')).toBeVisible();
    await expect(page.getByText('Ganesh Kumar')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /community outreach & early learning initiatives/i })
    ).toBeVisible();

    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
