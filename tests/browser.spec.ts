import { expect, test, type Page } from "@playwright/test"
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
const world = (p: Page) => p.getByRole("application", { name: "Editable park" })
async function point(p: Page, x: number, y: number) {
  await world(p).scrollIntoViewIfNeeded()
  const r = (await world(p).boundingBox())!
  return { x: r.x + (r.width * (x + 0.5)) / 20, y: r.y + (r.height * (y + 0.5)) / 20 }
}
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e
  })
})

test("The launch interaction, editing, undo, replay and reduced motion", async ({ page: p }, info) => {
  await p.emulateMedia({ reducedMotion: "reduce" })
  await p.goto("/")
  const play = button(p, "Play")
  await expect(play).toBeVisible()
  await expect(button(p, "Build a fence")).toBeInViewport()
  const start = await p.getByTestId("arrivals").textContent()
  await p.waitForTimeout(250)
  await expect(p.getByTestId("arrivals")).toHaveText(start!)
  await button(p, "4×").click()
  await button(p, "Build a fence").click()
  await expect(p.getByTestId("arrivals")).not.toHaveText(start!)
  await button(p, "Open a gap").click()
  await expect(button(p, "Close the gap")).toBeVisible()
  await button(p, "Pause").click()
  await button(p, "Undo").click()
  await expect(button(p, "Open a gap")).toBeVisible()
  await button(p, "Undo").click()
  await expect(button(p, "Build a fence")).toBeVisible()
  await button(p, "Fence").click()
  const a = await point(p, 10, 9),
    b = await point(p, 10, 14)
  if (info.project.name === "phone") {
    const session = await p.context().newCDPSession(p)
    for (const [type, touchPoints] of [
      ["touchStart", [a]],
      ["touchMove", [b]],
      ["touchEnd", []],
    ] as const) {
      await session.send("Input.dispatchTouchEvent", { type, touchPoints: [...touchPoints] })
    }
  } else {
    await p.mouse.move(a.x, a.y)
    await p.mouse.down()
    await p.mouse.move(b.x, b.y, { steps: 6 })
    await p.mouse.up()
  }
  await expect(button(p, "Open a gap")).toBeVisible()
  await button(p, "Inspect").click()
  const target = await point(p, 9, 12)
  await p.mouse.click(target.x, target.y)
  await expect(p.getByRole("heading", { name: /Walker \d+/ })).toBeVisible()
  await button(p, "Resume walk →").click()
  await p.getByText("Replay & reset").click()
  await button(p, "Restart on this map").click()
  await expect(button(p, "Open a gap")).toBeVisible()
  await expect(p.getByTestId("arrivals")).toHaveText("0 / 100 arrived")
  await button(p, "Restore original map").click()
  await expect(button(p, "Build a fence")).toBeVisible()
  await expect
    .poll(() => p.evaluate(() => document.body.scrollWidth - window.innerWidth))
    .toBeLessThanOrEqual(0)
})

test("Every terrain tool, blank gates, keyboard edits and scenarios", async ({ page: p }, info) => {
  await p.goto("/")
  await expect(button(p, "Pause")).toBeVisible()
  await p.waitForFunction(
    () => document.querySelector("canvas")?.getContext("2d")?.getImageData(10, 10, 1, 1).data[3] === 255,
  )
  for (const name of ["The fence", "Blank map"]) {
    await button(p, name).click()
    for (const [tool, x, y] of [
      ["Entry", 1, 11],
      ["Goal", 18, 11],
      ["Path", 4, 11],
      ["Tree", 8, 13],
      ["Sign", 7, 11],
      ["Water", 9, 13],
      ["Fence", 10, 12],
      ["Erase", 10, 12],
    ] as const) {
      await button(p, tool).click()
      const q = await point(p, x, y)
      if (info.project.name === "phone") await p.touchscreen.tap(q.x, q.y)
      else await p.mouse.click(q.x, q.y)
      await expect(button(p, "Undo")).toBeEnabled()
      await p.mouse.move(q.x, q.y + 1)
      await expect(p.locator("span[aria-live=polite]")).toHaveText(
        [x + 1, y + 1].join(", ") +
          " " +
          (tool === "Entry" ? "start" : tool === "Erase" ? "grass" : tool.toLowerCase()),
      )
    }
  }
  await button(p, "Fence").click()
  await world(p).focus()
  await p.keyboard.press("ArrowRight")
  await p.keyboard.press("Enter")
  await expect(p.locator("span[aria-live=polite]")).toHaveText("12, 13 fence")
  await p.keyboard.press("Space")
  await expect(button(p, "Play")).toBeVisible()
  await p.getByText("Crowd & terrain").click()
  await p.getByRole("slider", { name: "Grass regrowth" }).press("ArrowRight")
  await expect(p.getByRole("slider", { name: "Grass regrowth" })).toHaveValue("45")
  await button(p, "Campus").click()
  await button(p, "Show trail wear").click()
  await expect(button(p, "Hide trail wear")).toBeVisible()
  await button(p, "The lawn").click()
  for (const timing of ["After 50", "No sign", "At the start"]) {
    await button(p, timing).click()
    await expect(button(p, timing)).toHaveAttribute("aria-pressed", "true")
  }
})

test("Utility decisions, Q-learning and comparison", async ({ page: p }) => {
  await p.goto("/research")
  await p.getByRole("button", { name: /run episode/i }).click()
  await expect(p.getByText(/shortcut probability/i).first()).toBeVisible()
  await p.getByRole("button", { name: /^q-learning$/i }).click()
  await button(p, "+100").click()
  await expect(p.getByText("100 / 500")).toBeVisible()
  await p.getByRole("button", { name: /^compare$/i }).click()
  await expect(p.getByText(/comparison dashboard/i)).toBeVisible()
  await p.getByRole("button", { name: /^instant$/i }).click()
  await p.getByRole("button", { name: /^train$/i }).click()
  await expect(p.getByText("500 / 500")).toBeVisible()
})

test("Watch the first shortcut, follow a walker and try both sidewalks", async ({ page: p }) => {
  await p.goto("/")
  const news = p.locator(".bulletin")
  await expect(news).toContainText("June is first onto the grass.", { timeout: 12000 })
  await expect(button(p, "1×")).toHaveAttribute("aria-pressed", "true")
  await button(p, "Pause").click()
  await button(p, "Inspect").click()
  const q = await point(p, 3, 12)
  await p.mouse.click(q.x, q.y)
  const person = await p.locator(".profile h2").innerText()
  await button(p, "Follow " + person).click()
  await button(p, "Fence").click()
  await expect(news).toContainText(person)
  await button(p, "Hold").click()
  await button(p, "Whole map").click()
  await expect(button(p, "Whole map")).toHaveAttribute("aria-pressed", "true")
  await button(p, "Local view").click()
  await button(p, "Sidewalk").click()
  await expect(world(p)).toBeInViewport()
  await expect(button(p, "1×")).toHaveAttribute("aria-pressed", "true")
  await button(p, "2×").click()
  await button(p, "Inside edge").click()
  await expect(button(p, "2×")).toHaveAttribute("aria-pressed", "true")
  await expect(news).toContainText(/[1-9]\d* used the inside edge/, { timeout: 9000 })
  await button(p, "Outside edge").click()
  await expect(news).toContainText("0 used the outside edge")
})

test("Explore the larger parks, compare real routes and intervene on both crossings", async ({
  page: p,
}, info) => {
  await p.emulateMedia({ reducedMotion: "reduce" })
  await p.goto("/?map=trinity")
  const open = async (label: string) => button(p, label).click()
  const checkWidth = async () =>
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(button(p, "1×")).toHaveAttribute("aria-pressed", "true")
  await expect(button(p, "Trinity Bellwoods")).toHaveAttribute("aria-pressed", "true")
  await expect(button(p, "Play")).toBeVisible()
  await expect(p.getByRole("link", { name: /City of Toronto/ })).toHaveAttribute(
    "href",
    /toronto.ca.*#page=18/,
  )
  await open("Reveal real trails")
  await expect(p.locator(".bulletin")).toContainText("Gore Vale edge 0/")
  await checkWidth()
  await open("4×")
  await open("Play")
  await expect(p.locator(".bulletin")).toContainText(/Gore Vale edge [1-9]/, { timeout: 12000 })
  await open("Pause")
  await open("Hide comparison")
  await open("Fence")
  const c = world(p),
    b = (await c.boundingBox())!
  const x = b.x + (b.width * 27.5) / 32,
    y = b.y + (b.height * 21.5) / 32
  if (info.project.name === "phone") await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await p.mouse.move(x, y)
  await expect(p.locator("span[aria-live=polite]")).toHaveText("28, 22 fence")
  await open("Undo")
  await c.focus()
  await p.keyboard.press("ArrowRight")
  await p.keyboard.press("Enter")
  await expect(p.locator("span[aria-live=polite]")).toHaveText("18, 17 fence")
  await open("Central Park")
  await expect(p).toHaveURL(/map=central/)
  await expect(button(p, "4×")).toHaveAttribute("aria-pressed", "true")
  await open("Compare mapped walks")
  await expect(p.getByRole("link", { name: /Central Park Conservancy/ })).toHaveAttribute(
    "href",
    /centralparknyc.org/,
  )
  await open("Close Gapstow Bridge")
  await expect(button(p, "Reopen Gapstow Bridge")).toBeEnabled()
  await open("Undo")
  await expect(button(p, "Close Gapstow Bridge")).toBeEnabled()
  await checkWidth()
  await open("Urban plaza")
  await open("Close west approach")
  await open("Reopen west approach")
  await open("Show trail wear")
  await open("Campus")
  await open("Remove sidewalks")
  await open("The fence")
  await expect(button(p, "Build a fence")).toBeVisible()
  await expect(c).toBeInViewport()
  await checkWidth()
})
