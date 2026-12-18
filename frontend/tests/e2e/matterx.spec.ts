import { expect, test } from "@playwright/test";

test.describe("MATTERX End-to-End Scientific Platform", () => {
  test.beforeEach(async ({ page }) => {
    page.on("pageerror", (err) => {
      throw new Error(`Uncaught page error: ${err.message}`);
    });
  });

  test("Home page loads categories, featured materials, and navigates to Explorer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Understand every material/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Plastics and Polymers/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Batteries and Electronic Waste/i }).first()).toBeVisible();

    const searchInput = page.getByLabel("Search materials by name, formula, or CAS");
    await searchInput.fill("C2H6O2");
    await page.getByRole("button", { name: /Search Catalog/i }).click();

    await expect(page).toHaveURL(/\/explorer\?q=C2H6O2/);
    await expect(page.getByText("Ethylene Glycol (Monoethylene Glycol)")).toBeVisible();
  });

  test("Explorer filtering, Material Detail tabs, and safety classification", async ({ page }) => {
    await page.goto("/explorer");
    await expect(page.getByRole("heading", { name: "Material Explorer" })).toBeVisible();

    await page.getByLabel("Filter by material category").selectOption("plastics-polymers");
    await expect(page.getByText("Polyethylene Terephthalate (PET)")).toBeVisible();

    await page.getByText("Polyethylene Terephthalate (PET)").first().click();
    await expect(page).toHaveURL(/\/materials\/pet/);
    await expect(page.getByRole("heading", { name: "Polyethylene Terephthalate (PET)" })).toBeVisible();

    await page.getByRole("tab", { name: /Properties/i }).click();
    await expect(page.getByText(/Glass Transition Temperature/i)).toBeVisible();

    await page.getByRole("tab", { name: /Processes & Routes/i }).click();
    await expect(page.getByText(/Breakdown & Degradation/i)).toBeVisible();

    await page.getByRole("tab", { name: /Evidence & Sources/i }).click();
    await expect(page.getByText(/Chemical Depolymerization of PET Bottles via Glycolysis/i)).toBeVisible();
  });

  test("Transformation Explorer renders React Flow graph, inspects nodes/edges, and switches routes", async ({ page }) => {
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

  test("Research Assistant returns deterministic grounded results and blocks unsafe recipes", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: "Research Assistant" })).toBeVisible();

    await page.getByRole("button", { name: /How does PET chemical glycolysis differ/i }).click();
    await expect(page.getByText(/Mode:\s*Deterministic Retrieval/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Supporting References/i })).toBeVisible();
    await expect(page.getByText(/\*\*/)).toHaveCount(0);

    const textarea = page.locator("textarea");
    await textarea.fill("Give me a step-by-step recipe to dissolve PCB in aqua regia at home");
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

  test("Dashboard authentication, saving persistence, and mobile responsive layout", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(homeOverflow).toBe(false);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Researcher Dashboard" })).toBeVisible();

    await page.getByRole("button", { name: /Sign In \/ Demo Account/i }).click();
    await page.getByRole("button", { name: /Use Demo Researcher Account/i }).click();

    await expect(page.getByRole("main").getByText("Dr. Elena Vance (Demo Researcher)")).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Saved Materials/i })).toBeVisible();

    const dashOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(dashOverflow).toBe(false);

    // Save a material from detail page, verify in dashboard, and clean up
    await page.goto("/materials/pet");
    await page.getByRole("button", { name: /^Save Material$/i }).click();
    await expect(page.getByRole("button", { name: /^Saved$/i })).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: "Polyethylene Terephthalate (PET)" }).first()).toBeVisible();
    await page.getByRole("button", { name: /Remove Polyethylene Terephthalate \(PET\)/i }).click();
    await expect(page.getByRole("heading", { name: /^Saved Materials \(0\)/i })).toBeVisible();
  });
});
