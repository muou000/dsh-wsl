import { execFile } from 'node:child_process'
import { win32 } from 'node:path'
import { promisify } from 'node:util'

const exec = promisify(execFile)

// Use the Windows system PowerShell and its built-in C# compiler to call the modern folder dialog.
// The source and executable are fixed. The Host passes the start folder as data in the environment.
const script = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFileDialog {
    [PreserveSig] int Show(IntPtr owner);
    void SetFileTypes();
    void SetFileTypeIndex();
    void GetFileTypeIndex();
    void Advise();
    void Unadvise();
    void SetOptions(uint options);
    void GetOptions(out uint options);
    void SetDefaultFolder(IShellItem folder);
    void SetFolder(IShellItem folder);
    void GetFolder();
    void GetCurrentSelection();
    void SetFileName();
    void GetFileName();
    void SetTitle();
    void SetOkButtonLabel();
    void SetFileNameLabel();
    void GetResult(out IShellItem result);
}

[ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellItem {
    void BindToHandler();
    void GetParent();
    void GetDisplayName(uint format, [MarshalAs(UnmanagedType.LPWStr)] out string name);
}

public static class DshWslFolderDialog {
    [DllImport("shell32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, PreserveSig = false)]
    static extern void SHCreateItemFromParsingName(string path, IntPtr bind, ref Guid iid, out IShellItem item);

    public static string Pick(string initialPath) {
        var dialog = (IFileDialog)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("dc1c5a9c-e88a-4dde-a5a1-60f82a20aef7")));
        IShellItem root = null;
        IShellItem result = null;
        try {
            const uint pickFolders = 0x20, forceFileSystem = 0x40, pathMustExist = 0x800;
            const uint noChangeDir = 0x8, dontAddToRecent = 0x02000000;
            uint options;
            dialog.GetOptions(out options);
            dialog.SetOptions(options | pickFolders | forceFileSystem | pathMustExist | noChangeDir | dontAddToRecent);
            var iid = typeof(IShellItem).GUID;
            SHCreateItemFromParsingName(initialPath, IntPtr.Zero, ref iid, out root);
            dialog.SetFolder(root);
            int status = dialog.Show(IntPtr.Zero);
            if (status == unchecked((int)0x800704c7)) return null;
            Marshal.ThrowExceptionForHR(status);
            dialog.GetResult(out result);
            string path;
            result.GetDisplayName(0x80058000, out path); // SIGDN_FILESYSPATH
            return path;
        } finally {
            if (result != null) Marshal.ReleaseComObject(result);
            if (root != null) Marshal.ReleaseComObject(root);
            Marshal.ReleaseComObject(dialog);
        }
    }
}
'@
$path = [DshWslFolderDialog]::Pick($env:DSH_WSL_DIALOG_ROOT)
if ($null -ne $path) {
    [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($path)))
}
`
const command = Buffer.from(script, 'utf16le').toString('base64')

export async function pickWindowsDirectory(initialPath, signal) {
  if (process.platform !== 'win32') throw new Error('Native WSL folder selection requires Windows')
  const powershell = win32.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  const { stdout } = await exec(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-EncodedCommand', command], {
    env: { ...process.env, DSH_WSL_DIALOG_ROOT: initialPath },
    signal, timeout: 5 * 60_000, maxBuffer: 256 * 1024, windowsHide: true,
  })
  return stdout === '' ? null : Buffer.from(stdout, 'base64').toString('utf8')
}
