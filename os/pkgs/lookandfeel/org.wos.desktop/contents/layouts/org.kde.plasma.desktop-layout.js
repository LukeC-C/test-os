// First sign-in layout: no panels (the shell is the whole screen), and a plain
// #0e0f11 colour behind it on every desktop.
const desktops = desktopsForActivity(currentActivity());
for (let i = 0; i < desktops.length; i++) {
    const desktop = desktops[i];
    desktop.wallpaperPlugin = 'org.kde.color';
    desktop.currentConfigGroup = ['Wallpaper', 'org.kde.color', 'General'];
    desktop.writeConfig('Color', '#0e0f11');
}
