// DraftingToolSave.cs - optional second helper of the Drafting Tool, set up by "SetupSave.cmd" (README,
// "Save into a double-clicked drawing"). It does what DraftingTool.exe does for a double-clicked .dtool
// drawing, and also tells the page where the file is, so the first Save can put that place into the
// clipboard (a web page cannot open its save window in a given folder). Kept apart from
// DraftingTool.cs on purpose: Setup.cmd and the first helper stay exactly as they are, and running
// Setup.cmd again goes back to them.
//
//   DraftingToolSave.exe <file>      open a .dtool drawing (or a PDF or picture) in the tool
//   DraftingToolSave.exe /register   double-click on .dtool files uses this program (needs Setup.cmd first)
//
// Exit codes: 0 done, 1 failed, 4 Setup.cmd has not been run (no .dtool file type of the tool yet).
// Keep to C# 5: the compiler that comes with Windows knows nothing newer.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using Microsoft.Win32;

static class DraftingToolSave
{
    const string ProgId = "DraftingTool.Drawing";       // made by Setup.cmd (DraftingTool.cs)
    const int KeepMinutes = 3;                          // hand-over files are deleted after this
    static readonly string[] Types = { ".dtool", ".json", ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".webp" };

    static string WinDir { get { return AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\'); } }
    static string Root { get { return Path.GetDirectoryName(WinDir); } }  // the folder with index.html

    [STAThread]
    static int Main(string[] args)
    {
        bool register = args.Length > 0 && args[0].ToLowerInvariant() == "/register";
        try
        {
            if (register) return Register();
            return Open(args.Length > 0 ? args[0] : null);
        }
        catch (Exception e)
        {
            if (!register) MessageBoxW(IntPtr.Zero, "The Drafting Tool could not open the file.\n\n" + e.Message, "Drafting Tool", 0x30);
            else Console.Error.WriteLine(e.Message);
            return 1;
        }
    }

    // ---------- handing a file over to the page: like DraftingTool.cs, plus "path" ----------
    static int Open(string file)
    {
        string index = Path.Combine(Root, "index.html");
        if (!File.Exists(index)) throw new Exception("index.html was not found next to the windows folder. Run Setup.cmd and SetupSave.cmd again after moving the tool folder.");
        string url = new Uri(index).AbsoluteUri, written = null;
        if (file != null)
        {
            file = Path.GetFullPath(file);
            if (!File.Exists(file)) throw new Exception("The file was not found:\n" + file);
            if (Array.IndexOf(Types, Path.GetExtension(file).ToLowerInvariant()) < 0)
                throw new Exception("This file type is not supported. Use a .dtool drawing, a PDF or a picture.");
            byte[] data;
            using (var f = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                data = new byte[f.Length];
                int n = 0;
                while (n < data.Length) { int r = f.Read(data, n, data.Length - n); if (r <= 0) break; n += r; }
            }
            string inbox = Path.Combine(Root, "inbox");
            Directory.CreateDirectory(inbox);
            Cleanup(inbox);
            string id = DateTime.Now.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N").Substring(0, 6);
            written = Path.Combine(inbox, id + ".js");
            File.WriteAllText(written, "// handed over from Windows by DraftingToolSave.exe, deleted after a few minutes\n" +
                "window.DT_INBOX = {\"id\":\"" + id + "\",\"name\":\"" + JsString(Path.GetFileName(file)) +
                "\",\"path\":\"" + JsString(file) +
                "\",\"data\":\"" + Convert.ToBase64String(data) + "\"};\n", Encoding.ASCII);
            url += "?inbox=" + id;
        }
        StartEdge(url);
        if (written != null)
        {
            Thread.Sleep(KeepMinutes * 60000); // the page has long read it by now; do not leave plans lying around
            try { File.Delete(written); } catch (Exception) { }
        }
        return 0;
    }

    static void Cleanup(string inbox)
    {
        foreach (string f in Directory.GetFiles(inbox, "*.js"))
        {
            try { if (File.GetLastWriteTimeUtc(f) < DateTime.UtcNow.AddMinutes(-KeepMinutes)) File.Delete(f); }
            catch (Exception) { }
        }
    }

    // ASCII only, so the script reads the same whatever encoding the browser assumes
    static string JsString(string s)
    {
        var b = new StringBuilder();
        foreach (char c in s)
        {
            if (c < 32 || c > 126 || c == '"' || c == '\\') b.Append("\\u").Append(((int)c).ToString("x4"));
            else b.Append(c);
        }
        return b.ToString();
    }

    static void StartEdge(string url)
    {
        string edge = FindEdge();
        if (edge != null) Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "\"") { UseShellExecute = false });
        else Process.Start("microsoft-edge:" + url);
    }

    static string FindEdge()
    {
        var places = new List<string>();
        foreach (RegistryKey hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            foreach (string key in new[] { @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe", @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" })
            {
                using (RegistryKey k = hive.OpenSubKey(key))
                {
                    if (k != null && k.GetValue("") is string) places.Add(((string)k.GetValue("")).Trim('"'));
                }
            }
        }
        foreach (string pf in new[] { "ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA" })
        {
            string d = Environment.GetEnvironmentVariable(pf);
            if (!string.IsNullOrEmpty(d)) places.Add(Path.Combine(d, @"Microsoft\Edge\Application\msedge.exe"));
        }
        foreach (string p in places) if (File.Exists(p)) return p;
        return null;
    }

    // ---------- double-click on .dtool files: only the "open" command changes (HKEY_CURRENT_USER) ----------
    static int Register()
    {
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(@"Software\Classes\" + ProgId))
        {
            if (k == null) return 4; // Setup.cmd makes the file type, its icon and the shortcuts
        }
        string exe = Path.Combine(WinDir, "DraftingToolSave.exe");
        using (RegistryKey k = Registry.CurrentUser.CreateSubKey(@"Software\Classes\" + ProgId + @"\shell\open\command")) k.SetValue("", "\"" + exe + "\" \"%1\"");
        SHChangeNotify(0x08000000, 0, IntPtr.Zero, IntPtr.Zero);
        return 0;
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int MessageBoxW(IntPtr h, string text, string caption, uint type);
    [DllImport("shell32.dll")] static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);
}
