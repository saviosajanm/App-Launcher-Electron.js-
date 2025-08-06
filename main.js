const electron = require("electron");
const fs = require('fs');
const url = require('url');
const path = require('path');

const { app, BrowserWindow, Menu} = electron;
const { exec } = require('child_process');

let mainWindow;
let childWindow;

const filepathsFile = path.join(__dirname, 'filepaths.json');

process.env.NODE_ENV = 'production';

app.on('ready', () => {
    mainWindow = new BrowserWindow({
        width: 600,
        height: 200,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadURL(url.format({
        pathname: path.join(__dirname, 'mainWindow.html'),
        protocol: 'file:',
        slashes: true
    }));

    mainWindow.on('closed', () => app.quit());

    buildAndSetMenu();
});

function createChildWindow(htmlFile, title) {
    childWindow = new BrowserWindow({
        width: 400,
        height: 400,
        title,
        frame: true, // <-- Restored standard window controls
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    childWindow.loadURL(url.format({
        pathname: path.join(__dirname, htmlFile),
        protocol: 'file:',
        slashes: true
    }));

    childWindow.on('close', () => {
        childWindow = null;
        buildAndSetMenu();
    });
}


function buildAndSetMenu() {
    const openAppsSubmenu = [
        {
            label: "Open Notepad",
            click() { exec('start notepad', { shell: true }); }
        },
        {
            label: "Open Paint",
            click() { exec('start mspaint', { shell: true }); }
        },
        {
            label: "Open Control Panel",
            click() { exec('control', { shell: true }); }
        }
    ];

    try {
        if (fs.existsSync(filepathsFile)) {
            const fileData = fs.readFileSync(filepathsFile);
            const apps = JSON.parse(fileData);

            for (const [name, exePathRaw] of Object.entries(apps)) {
                const exePathCleaned = exePathRaw
                    .replace(/^"+|"+$/g, '')       // remove any existing wrapping quotes
                    .replace(/\\\\/g, '\\');       // reduce double backslashes to single

                const exePathQuoted = exePathCleaned.includes(' ') ? `"${exePathCleaned}"` : exePathCleaned;

                openAppsSubmenu.push({
                    label: `Open ${name}`,
                    click() {
                        exec(exePathQuoted, { shell: true }, (err) => {
                            if (err) console.error(`Error launching ${name}:`, err);
                        });
                    }
                });
            }

        }
    } catch (err) {
        console.error('Error reading filepaths.json:', err);
    }

    const mainMenuTemplate = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Quit',
                    accelerator: process.platform === 'darwin' ? 'Command+Q' : 'Ctrl+Q',
                    click: () => app.quit()
                }
            ]
        },
        {
            label: 'Open Apps',
            submenu: openAppsSubmenu
        },
        {
            label: 'Manage Apps',
            submenu: [
                {
                    label: 'Add App',
                    click: () => createChildWindow('addWindow.html', 'Add App')
                },
                {
                    label: 'Edit App',
                    click: () => createChildWindow('editWindow.html', 'Edit App')
                },
                {
                    label: 'Remove App',
                    click: () => createChildWindow('removeWindow.html', 'Remove App')
                }
            ]
        }
    ];

    if (process.env.NODE_ENV !== 'production') {
        mainMenuTemplate.push({
            label: 'Developer',
            submenu: [
                { role: 'reload' },
                {
                    label: 'Toggle DevTools',
                    accelerator: process.platform === 'darwin' ? 'Command+I' : 'Ctrl+I',
                    click(item, focusedWindow) {
                        focusedWindow.toggleDevTools();
                    }
                }
            ]
        });
    }

    const menu = Menu.buildFromTemplate(mainMenuTemplate);
    Menu.setApplicationMenu(menu);
}
