
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("negative: choosing no size explains the problem and keeps the bag empty", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();

  await expect(page.locator("#size-error")).toBeVisible();
  await expect(page.locator("#size-error")).not.toBeEmpty();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("product detail format exposes a gallery and a sticky purchase panel", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".product-breadcrumb")).toBeVisible();
  await expect(page.locator(".product-gallery")).toBeVisible();
  await expect(page.locator(".purchase-panel")).toBeVisible();

  await page.getByRole("button", { name: "Detail view" }).click();

  await expect(page.locator(".product-gallery")).toHaveAttribute(
    "data-view",
    "detail",
  );
  await expect(page.locator(".visual-label")).toContainText("Detail view");
});

test("positive: a shopper can choose sizes, add items, and empty the demo bag", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('input[name="size"][value="M"]').check();

  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();

  await expect(page.locator("#bag-count")).toHaveText("1");
  await expect(page.locator("#bag-status")).toContainText("M");

  await page.locator('input[name="size"][value="L"]').check();

  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();

  await expect(page.locator("#bag-count")).toHaveText("2");

  await page
    .getByRole("button", { name: "Empty demo bag", exact: true })
    .click();

  await expect(page.locator("#bag-count")).toHaveText("0");

  await page.reload();
  await expect(page.locator("#bag-count")).toHaveText("0");
});

test("positive: a demo order is saved and can be found after reloading", async ({
  page,
}) => {
  await page.goto("/");

  await page.locator('input[name="size"][value="M"]').check();
  await page.locator("#quantity").fill("2");

  await page
    .getByRole("button", { name: "Add to demo bag", exact: true })
    .click();

  await expect(page.locator("#bag-count")).toHaveText("2");
  await expect(page.locator("#bag-total")).toContainText("$56.00");

  await page
    .getByRole("button", { name: /Place demo order/ })
    .click();

  const orderHeading = page.locator(".order-card h3");

  await expect(orderHeading).toHaveCount(1);
  await expect(orderHeading).toContainText("Order ED-");
  await expect(page.locator(".order-items")).toContainText(
    "White T-shirt · Size M · Quantity 2",
  );
  await expect(page.locator(".order-total")).toHaveText(
    "Order total: $56.00",
  );

  const savedReference = await orderHeading.textContent();

  await page.reload();

  await expect(page.locator(".order-card h3")).toHaveText(savedReference);
  await expect(page.locator(".order-items")).toContainText(
    "White T-shirt · Size M · Quantity 2",
  );
  await expect(page.locator(".order-total")).toHaveText(
    "Order total: $56.00",
  );
});

test("optional style choice shows a matching idea without changing the bag", async ({
  page,
}) => {
  await page.goto("/");

  const understated = page.getByRole("button", {
    name: "Keep it understated",
  });

  const expressive = page.getByRole("button", {
    name: "Add a little expression",
  });

  const suggestion = page.locator("#style-suggestion");

  await expect(suggestion).toBeHidden();

  await understated.click();

  await expect(understated).toHaveAttribute("aria-pressed", "true");
  await expect(expressive).toHaveAttribute("aria-pressed", "false");

  await expect(suggestion).toHaveText(
    "Keep it easy: pair the white tee with pieces you already enjoy wearing.",
  );

  await expect(page.locator("#bag-count")).toHaveText("0");

  await expressive.click();

  await expect(understated).toHaveAttribute("aria-pressed", "false");
  await expect(expressive).toHaveAttribute("aria-pressed", "true");

  await expect(suggestion).toHaveText(
    "Try the white tee with a color or pattern you already like.",
  );

  await page.reload();
  await expect(page.locator("#style-suggestion")).toBeHidden();
});

test("style guide uses the Everyday logo and live color tokens", async ({
  page,
}) => {
  await page.goto("/styleguide.html");

  await expect(page.locator(".wordmark")).toHaveAttribute(
    "src",
    "assets/everyday-daily-fold.svg",
  );

  await expect(page.locator('[data-color-token="--color-paper"]')).toHaveText(
    "#f7f7f3",
  );

  await expect(page.locator('[data-color-token="--color-ink"]')).toHaveText(
    "#171a18",
  );

  await expect(page.locator(".persuasion-grid > div")).toHaveCount(2);
});

test("keyboard: the skip link, size controls, quantity, and add button work", async ({
  page,
}) => {
  await page.goto("/");

  await page.keyboard.press("Tab");

  const skip = page.getByRole("link", { name: /skip/i });

  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");

  await page.locator('input[name="size"][value="S"]').focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");

  await expect(page.locator('input[name="size"][value="M"]')).toBeChecked();

  await page.keyboard.press("Tab");
  await expect(page.locator("#quantity")).toBeFocused();

  await page.keyboard.press("Tab");

  await expect(
    page.getByRole("button", { name: "Add to demo bag", exact: true }),
  ).toBeFocused();

  await page.keyboard.press("Enter");

  await expect(page.locator("#bag-count")).toHaveText("1");
});

for (const route of ["/", "/styleguide.html", "/studio.html"]) {
  test(`page integrity and automated accessibility: ${route}`, async ({
    page,
  }) => {
    const failures = [];

    page.on("pageerror", (error) => failures.push(error.message));

    page.on("response", (response) => {
      if (
        response.url().startsWith("http://127.0.0.1:5174") &&
        response.status() >= 400
      ) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });

    await page.goto(route);
    await expect(page.getByRole("main")).toBeVisible();

    const brokenImages = await page
      .locator("img")
      .evaluateAll((images) =>
        images
          .filter((image) => !image.complete || image.naturalWidth === 0)
          .map((image) => image.src),
      );

    expect(brokenImages).toEqual([]);

    const links = await page
      .locator("a[href]")
      .evaluateAll((anchors) =>
        anchors.map((anchor) => anchor.getAttribute("href")),
      );

    for (const href of links) {
      if (href.startsWith("#")) {
        expect(
          await page.locator(`[id="${href.slice(1)}"]`).count(),
          href,
        ).toBeGreaterThan(0);
      } else if (!/^(https?:|mailto:)/.test(href)) {
        const response = await page.request.get(
          new URL(href, page.url()).href,
        );

        expect(response.ok(), href).toBeTruthy();
      }
    }

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
    expect(failures).toEqual([]);
  });

  test(`narrow screen: readable page without horizontal overflow ${route}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(route);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();

    await expect(page.getByRole("main")).toBeVisible();
  });
}
