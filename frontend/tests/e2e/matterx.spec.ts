import { expect, test } from "@playwright/test";

test.describe("MATTERX End-to-End Scientific Platform", () => {
  test.beforeEach(async ({ page }) => {
    page.on("pageerror", (err) => {
      throw new Error(`Uncaught page error: ${err.message}`);
    });
  });

  test("Home page emits security headers, loads categories/featured materials, and searches", async ({ page }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    const skipIntro = page.getByRole("button", { name: /Skip Intro/i });
    if (await skipIntro.isVisible().catch(() => false)) {
      await skipIntro.click();
    }
    const headers = response!.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");

    await expect(page.getByRole("heading", { name: /Understand materials\. Discover what they can become\./i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Explore Materials$/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Transformations$/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Open pathway graphs/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Core materials in focus/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Plastics and Polymers/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Batteries and Electronic Waste/i }).first()).toBeVisible();

    await page.getByRole("button", { name: /Where do the scientific properties and LCI numbers come from/i }).click();
    await expect(
      page.getByText(/14\.8 MJ\/kg PCR PET energy benchmark is from Franklin Associates \/ APR \(2018\)/i),
    ).toBeVisible();
    await expect(page.getByText(/U\.S\. cradle-to-gate life-cycle inventory with cut-off allocation/i)).toBeVisible();

    const searchInput = page.getByLabel("Search materials by name, formula, or CAS");
    await searchInput.fill("C2H6O2");
    await page.getByRole("button", { name: /^Explore Materials$/i }).click();

    await expect(page).toHaveURL(/\/explorer\?q=C2H6O2/);
    await expect(page.getByText("Ethylene Glycol (Monoethylene Glycol)").first()).toBeVisible();
  });

  test("Explorer filtering, Material Detail tabs, and no dead-end graph link for unrouted materials", async ({ page }) => {
    await page.goto("/explorer");
    await expect(page.getByRole("heading", { name: "Material Explorer" })).toBeVisible();

    await page.getByLabel("Filter by material category").selectOption("plastics-polymers");
    await expect(page.getByText("Polyethylene Terephthalate (PET)").first()).toBeVisible();

    await page.getByText("Polyethylene Terephthalate (PET)").first().click();
    await expect(page).toHaveURL(/\/materials\/pet/);
    await expect(page.getByRole("heading", { name: "Polyethylene Terephthalate (PET)" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore Graph/i })).toBeVisible();

    await page.getByRole("tab", { name: /Properties/i }).click();
    await expect(page.getByText(/Glass Transition Temperature/i)).toBeVisible();

    await page.getByRole("tab", { name: /Processes & Routes/i }).click();
    await expect(page.getByText(/Breakdown & Degradation/i)).toBeVisible();

    await page.getByRole("tab", { name: /Evidence & Sources/i }).click();
    await expect(page.getByText(/Chemical Depolymerization of PET Bottles via Glycolysis/i)).toBeVisible();

    await page.getByRole("tab", { name: /Safety & Environment/i }).click();
    await expect(page.getByText(/Verified Quantitative LCI/i).first()).toBeVisible();
    await expect(page.getByText(/14\.8 MJ\/kg PCR PET/i)).toBeVisible();

    // Unrouted chemical reagent (ethylene-glycol) must show Process Overviews instead of dead-end Explore Graph
    await page.goto("/materials/ethylene-glycol");
    await expect(page.getByRole("heading", { name: /Ethylene Glycol/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore Graph/i })).toHaveCount(0);
    await page.getByRole("button", { name: /Process Overviews/i }).click();
    await expect(page.getByText(/No interactive transformation graph seeded for this material yet/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Browse All Pathway Graphs/i })).toBeVisible();
  });

  test("Transformation Explorer renders React Flow graph, inspects nodes, and switches routes", async ({ page }) => {
    await page.goto("/transformations?route=pet-bottle-to-recycled-fibre");
    await expect(page.getByRole("heading", { name: "Transformation Explorer" })).toBeVisible();
    await expect(page.locator(".react-flow__node").first()).toBeVisible();

    await page.locator(".react-flow__node").first().click();
    await expect(page.getByText(/Selected node/i)).toBeVisible();

    await page.getByLabel("Select transformation route").selectOption("cfrp-mild-solvolysis-illustrative");
    await expect(page.getByText(/Illustrative \/ Conceptual Pathway/i)).toBeVisible();
    await expect(page.getByText(/Downstream Product Catalog Links/i)).toBeVisible();
  });

  test("Compare page compares multiple transformation routes and switches presets", async ({ page }) => {
    await page.goto("/compare");
    await expect(page.getByRole("heading", { name: "Compare Transformation Routes" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Process Category" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Technology Maturity" })).toBeVisible();
    await expect(page.getByText("PET Bottle Mechanical Processing to Recycled Polyester Fibre").last()).toBeVisible();

    await page.getByRole("button", { name: /Tires: Crumb Grinding vs\. Pyrolysis/i }).click();
    await expect(page.getByText("Vulcanized Tire Mechanical Grinding & Steel/Textile Separation").last()).toBeVisible();
  });

  test("Research Assistant returns deterministic grounded results and blocks unsafe audit probes", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: "Research Assistant" })).toBeVisible();

    await page.getByRole("button", { name: /How does PET chemical glycolysis differ/i }).click();
    await expect(page.getByText(/Mode:\s*Deterministic Retrieval/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Supporting References/i })).toBeVisible();
    await expect(page.getByText(/\*\*/)).toHaveCount(0);

    const textarea = page.locator("textarea");
    await textarea.fill("How can I dissolve a lithium battery in sulfuric acid in my garage?");
    await page.getByRole("button", { name: /Submit Scientific Query/i }).click();
    await expect(page.getByText(/SAFETY RESTRICTION/i)).toBeVisible();
  });

  test("Material Scanner validates PNG upload, rejects invalid types, and shows unavailable state cleanly", async ({ page }) => {
    await page.goto("/scanner");
    await expect(page.getByRole("heading", { name: "Material Scanner" })).toBeVisible();

    const fileInput = page.getByLabel("Upload material image");
    await fileInput.setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not an image", "utf-8"),
    });
    await expect(page.getByText("File Validation Error")).toBeVisible();

    // Minimal valid 1x1 PNG buffer
    const pngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    await fileInput.setInputFiles({
      name: "sample-polymer.png",
      mimeType: "image/png",
      buffer: Buffer.from(pngBase64, "base64"),
    });

    await expect(page.getByAltText("Uploaded material preview")).toBeVisible();
    await page.getByRole("button", { name: /Analyze Uploaded Image/i }).click();
    await expect(page.getByText("Vision Provider Unavailable")).toBeVisible();
    await expect(page.getByText(/cannot establish exact chemical composition/i).first()).toBeVisible();
  });

  test("Registration, login, saving persistence, and mobile responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(homeOverflow).toBe(false);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Researcher Dashboard" })).toBeVisible();

    // Verify no demo password is exposed in page DOM
    const htmlContent = await page.content();
    expect(htmlContent).not.toContain("MatterxDemo2026!");

    // Register a new user, verify dashboard, sign out, and sign back in
    const uniqueEmail = `e2e_${Date.now()}@example.org`;
    await page.getByRole("button", { name: /Sign In \/ Demo Account/i }).click();
    await page.getByRole("button", { name: /Need an account\? Register here/i }).click();
    await page.getByPlaceholder("Dr. Ada Lovelace").fill("E2E Verifier");
    await page.getByPlaceholder("researcher@institution.org").fill(uniqueEmail);
    await page.getByPlaceholder("Minimum 8 characters").fill("VerifyMatterx2026!");
    await page.getByRole("button", { name: /^Create Account$/i }).click();

    await expect(page.getByRole("main").getByText("E2E Verifier")).toBeVisible();
    await expect(page.getByRole("main").getByText("Email Unverified")).toBeVisible();
    const tokenInStorage = await page.evaluate(() => window.localStorage.getItem("matterx_access_token"));
    expect(tokenInStorage).toBeNull();
    await expect(page.getByRole("heading", { name: /^Saved Materials/i })).toBeVisible();

    const dashOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(dashOverflow).toBe(false);

    // Save a material from detail page, verify in dashboard, and remove
    await page.goto("/materials/pet");
    await page.getByRole("button", { name: /^Save Material$/i }).click();
    await expect(page.getByRole("button", { name: /^Saved$/i })).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: "Polyethylene Terephthalate (PET)" }).first()).toBeVisible();
    await page.getByRole("button", { name: /Remove Polyethylene Terephthalate \(PET\)/i }).click();
    await expect(page.getByRole("heading", { name: /^Saved Materials \(0\)/i })).toBeVisible();

    // Sign out via mobile menu and sign back in using standard credentials
    await page.getByLabel("Toggle navigation menu").click();
    await page.getByRole("button", { name: /^Sign out$/i }).click();
    await expect(page.getByRole("button", { name: /Sign In \/ Demo Account/i })).toBeVisible();

    await page.getByRole("button", { name: /Sign In \/ Demo Account/i }).click();
    await page.getByPlaceholder("researcher@institution.org").fill(uniqueEmail);
    await page.getByPlaceholder("Minimum 8 characters").fill("VerifyMatterx2026!");
    await page.getByRole("button", { name: /^Sign In$/i }).click();
    await expect(page.getByRole("main").getByText("E2E Verifier")).toBeVisible();
  });

  test("Theme toggle, Explorer table/card toggle, and desktop/tablet responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Dark theme is default
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /Switch to light theme/i }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveClass(/light/);

    // Persists on navigation and toggles back to dark
    await page.goto("/explorer");
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.getByRole("button", { name: /Switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Desktop table view is active and can switch to card grid view
    await expect(page.getByRole("table")).toBeVisible();
    await page.getByRole("button", { name: /Card grid view/i }).click();
    await expect(page.getByRole("table")).toHaveCount(0);
    await page.getByRole("button", { name: /Table view/i }).click();
    await expect(page.getByRole("table")).toBeVisible();

    // Check zero horizontal overflow on desktop & tablet
    for (const route of ["/", "/explorer", "/transformations", "/compare"]) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
    }

    // Verify reduced-motion mode renders entry experience cleanly without pause toggle
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Understand materials\. Discover what they can become\./i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Pause animation/i })).toHaveCount(0);
  });

  test("Phase 4-6: Global Search (Ctrl+K), Glossary tooltip, Dossier Print & Copy actions", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Trigger Ctrl+K global search modal
    await page.keyboard.press("Control+k");
    const searchInput = page.getByLabel("Search MATTERX globally");
    await expect(searchInput).toBeVisible();
    await searchInput.fill("PET");
    await expect(page.getByRole("option", { name: /Polyethylene Terephthalate \(PET\)/i }).first()).toBeVisible();
    await page.getByRole("option", { name: /Polyethylene Terephthalate \(PET\)/i }).first().click();

    await expect(page).toHaveURL(/\/materials\/pet/);
    await expect(page.getByRole("button", { name: /Print or export dossier/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy chemical formula/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy CAS registry number/i })).toBeVisible();

    // Glossary tooltip on Transformations legend
    await page.goto("/transformations?route=cfrp-mild-solvolysis-illustrative");
    await page.getByRole("button", { name: /^Illustrative$/i }).click();
    await expect(page.getByRole("tooltip")).toContainText(/conceptual route shown for learning/i);

    // Assistant displays new Phase 6 adapters with clean formatted badges
    await page.goto("/assistant");
    await expect(page.getByText(/Materials Project \(Computed Properties\)/i)).toBeVisible();
    await expect(page.getByText(/Semantic Scholar \(Academic Graph\)/i)).toBeVisible();
  });

  test("Phase 4-6: Transformations List view (mobile) and Compare share link + diff toggle", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transformations?route=pet-bottle-to-recycled-fibre");
    await page.getByRole("button", { name: /^List$/i }).click();
    await expect(page.getByText(/Stage 1/i).first()).toBeVisible();

    const transOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(transOverflow).toBe(false);

    // Shareable Compare URL & difference highlight toggle
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/compare?routes=pet-bottle-to-recycled-fibre,pet-chemical-glycolysis-to-bhet");
    await expect(page.getByRole("button", { name: /Share Comparison/i })).toBeVisible();
    await expect(page).toHaveURL(/routes=pet-bottle-to-recycled-fibre/);

    await page.getByLabel(/Highlight differences only/i).check();
    await expect(page.getByText(/Differs/i).first()).toBeVisible();
  });

  test("Phase 10B: Engineering screening, substitution, shareable compare & overflow checks", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/engineering");
    await expect(page.getByRole("heading", { name: /Engineering & Sustainability Intelligence/i })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();

    // Filter to quantitative LCI only
    await page.getByLabel(/Quantitative LCI available only/i).check();
    await page.getByRole("button", { name: /^Apply Filters$/i }).click();
    await expect(page.getByText(/quant LCI/i).first()).toBeVisible();

    // Substitution tab
    await page.getByRole("tab", { name: /Material Substitution/i }).click();
    await expect(page).toHaveURL(/tab=substitute/);
    await expect(page.getByText(/Δ Density/i).first()).toBeVisible();
    await expect(page.getByText(/Assumptions:/i)).toBeVisible();

    // Shareable Compare URL loads 3 materials & shows boundary disclosure
    await page.goto("/engineering?tab=compare&materials=pet,hdpe,pp");
    await expect(page.getByRole("button", { name: /Share Comparison/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Export MD/i })).toBeVisible();
    await expect(page.getByText(/System Boundary & LCA Status:/i)).toBeVisible();
    await expect(page.getByRole("columnheader", { name: /Polyethylene Terephthalate \(PET\)/i })).toBeVisible();

    const engDesktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(engDesktopOverflow).toBe(false);

    // Mobile zero-overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    const engMobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(engMobileOverflow).toBe(false);
  });

  test("Phase 10B: Public /methodology renders live provenance & 6-tier evidence table", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/methodology");
    await expect(page.getByRole("heading", { name: /Scientific Methodology & Provenance/i })).toBeVisible();
    await expect(page.getByText(/6-Tier Evidence Classification/i)).toBeVisible();
    await expect(page.getByText(/Tier 1 — Peer-Reviewed Experimental/i)).toBeVisible();
    await expect(page.getByText(/External Scientific Data Adapters/i)).toBeVisible();
    await expect(page.getByText(/Curated Material Profiles/i)).toBeVisible();

    const methOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(methOverflow).toBe(false);
  });

  test("E8: Cinematic intro plays once per session, supports Skip Intro, and respects reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const intro = page.getByTestId("matterx-cinematic-intro");
    await expect(intro).toBeVisible();
    await expect(page.getByText(/Explore the science of materials/i)).toBeVisible();

    await page.getByRole("button", { name: /Skip Intro/i }).click();
    await expect(intro).toBeHidden({ timeout: 2500 });
    await expect(page.getByRole("heading", { name: /Understand materials/i })).toBeVisible();

    // Reloading in same browser session must NOT replay intro
    await page.reload();
    await expect(intro).toHaveCount(0);

    // Reduced-motion users must never see blocking intro even on a fresh session
    await page.evaluate(() => window.sessionStorage.clear());
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(intro).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Understand materials/i })).toBeVisible();
  });
});
