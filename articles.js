export const initialPosts = [
  {
    slug: "gallery-on-demand",
    title: "Why my gallery stops drawing when you stop scrolling",
    date: "2026-12-20",
    published: true,
    body: `A visitor reading about a project has no reason to keep their GPU busy. The camera is still, the frames are still, and the picture on the screen hasn’t changed.

## Start with movement
I use scroll position to work out which painting should face the camera. Pointer movement adjusts the viewing angle. When either changes, the scene requests a frame.

## Let the motion settle
A hanging frame needs a moment to settle after the camera moves. The renderer requests another frame while that swing is visible. Once the motion fades, the loop stops.

## Check the quiet moments
An easy test is to open the Performance panel, scroll to a frame and let go. Look for repeated rendering work after the picture settles. I also test with reduced motion enabled, where the site offers a simpler gallery.`,
  },
  {
    slug: "saving-dashboard-edits",
    title: "What happens when two tabs edit the same portfolio?",
    date: "2026-12-20",
    published: true,
    body: `Imagine fixing a project title in one tab while a second tab still shows yesterday’s version. Saving a new biography from the second tab could also undo the title change.

## Keep the version with the edit
My studio loads the portfolio with its storage version. When I publish, it submits both the edited content and the version it started with.

## Check at the point of writing
The storage write includes a condition that the version must still match. This matters because another tab can save between reading a record and writing it back.

If the versions differ, the studio asks me to reload. I can copy my edits first, check what changed and apply them to the latest version.`,
  },
];
