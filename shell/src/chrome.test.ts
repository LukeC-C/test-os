import { chromeArgs } from './chrome';

it("opens Chrome as its own window class with the Workspace's own profile", () => {
  expect(chromeArgs('school', 'https://x.test', '/home/wos')).toEqual([
    '--ozone-platform=x11',
    '--class=wos-chrome-school',
    '--user-data-dir=/home/wos/.local/share/workspace-os/chrome/school',
    'https://x.test',
  ]);
});
