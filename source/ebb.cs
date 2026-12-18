using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Windows.Forms;

[assembly: AssemblyTitle("ebb")]
[assembly: AssemblyInformationalVersion("1.0.0-rc.1")]
[assembly: AssemblyProduct("ebb")]
[assembly: AssemblyDescription("ebb browser for Windows")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class Ebb {
  // Chromium runs network and rendering services in Windows AppContainers.
  // A ZIP extracted in a private folder may lose the installation directory ACL.
  // Only the shipped binaries need these rights. Keep profile data private.
  static void PrepareEngine(string path) {
    var directory = new DirectoryInfo(path);
    if ((directory.Attributes & FileAttributes.ReparsePoint) != 0)
      throw new IOException("Use an extracted engine folder instead of a directory link.");
    var acl = directory.GetAccessControl();
    bool changed = false;
    foreach (var id in new string[] { "S-1-15-2-1", "S-1-15-2-2" }) {
      var principal = new SecurityIdentifier(id);
      var inheritance = InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit;
      bool found = false;
      foreach (FileSystemAccessRule rule in acl.GetAccessRules(true,true,typeof(SecurityIdentifier))) {
        if (rule.IdentityReference.Equals(principal) && rule.AccessControlType == AccessControlType.Allow &&
            (rule.InheritanceFlags & inheritance) == inheritance &&
            (rule.FileSystemRights & FileSystemRights.ReadAndExecute) == FileSystemRights.ReadAndExecute) found = true;
      }
      if (!found) {
        acl.AddAccessRule(new FileSystemAccessRule(principal,FileSystemRights.ReadAndExecute,
          inheritance,PropagationFlags.None,AccessControlType.Allow));
        changed = true;
      }
    }
    if (changed) directory.SetAccessControl(acl);
    // Windows can preserve an old ACL when a replacement DLL is moved
    // within a volume. Check the two engine DLLs independently on startup.
    foreach (var file in new string[] { "chrome.dll", "chrome_renderer.dll" }) {
      var dll = new FileInfo(Path.Combine(path, file));
      if ((dll.Attributes & FileAttributes.ReparsePoint) != 0)
        throw new IOException("Use an extracted engine DLL instead of a file link.");
      var fileAcl = dll.GetAccessControl();
      bool repair = false;
      foreach (var id in new string[] { "S-1-15-2-1", "S-1-15-2-2" }) {
        var sid = new SecurityIdentifier(id);
        bool read = false;
        foreach (FileSystemAccessRule rule in fileAcl.GetAccessRules(true,true,typeof(SecurityIdentifier))) {
          if (rule.IdentityReference.Equals(sid) && rule.AccessControlType == AccessControlType.Allow &&
              (rule.FileSystemRights & FileSystemRights.ReadAndExecute) == FileSystemRights.ReadAndExecute)
            read = true;
        }
        if (!read) {
          fileAcl.AddAccessRule(new FileSystemAccessRule(sid,FileSystemRights.ReadAndExecute,AccessControlType.Allow));
          repair = true;
        }
      }
      if (repair) dll.SetAccessControl(fileAcl);
    }
  }
  [System.Runtime.InteropServices.DllImport("kernel32.dll", ExactSpelling=true, CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
  static extern int GetCurrentPackageFamilyName(ref uint length, System.Text.StringBuilder name);
  static string PackageFamily() {
    uint length=0;
    int result=GetCurrentPackageFamilyName(ref length,null);
    if (result==15700) return null; // APPMODEL_ERROR_NO_PACKAGE
    if (result!=122 || length>256) throw new IOException("Cannot identify ebb package.");
    var name=new System.Text.StringBuilder((int)length);
    if (GetCurrentPackageFamilyName(ref length,name)!=0) throw new IOException("Cannot read package identity.");
    return name.ToString();
  }
  [STAThread]
  public static int Main(string[] args) {
    try {
      var root = AppDomain.CurrentDomain.BaseDirectory;
      var engine = Path.Combine(root, "engine", "chrome.exe");
      var app = Path.Combine(root, "app");
      if (!File.Exists(engine) || !File.Exists(Path.Combine(app, "Dusk.png")) ||
          !File.Exists(Path.Combine(root, "engine", "ebb-native.txt")))
        throw new FileNotFoundException("Keep ebb.exe with the entire app and engine folders. Extract the ZIP first.");
      string family=PackageFamily();
      if (family==null) PrepareEngine(Path.GetDirectoryName(engine));
      if (Array.IndexOf(args,"--prepare-engine-only") >= 0) return 0;
      string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
          "DakshHQ", "ebb", family ?? "Candidate1");
      Directory.CreateDirectory(profile);
      var settings = Path.Combine(profile,"Default","Preferences");
      if (!File.Exists(settings) && !File.Exists(Path.Combine(profile,"Local State"))) {
        Directory.CreateDirectory(Path.GetDirectoryName(settings));
        using (var writer = new StreamWriter(new FileStream(settings,FileMode.CreateNew,FileAccess.Write))) {
          writer.Write("{\"NewTabPage\":{\"FooterVisible\":false}}");
        }
      }
      var start = new ProcessStartInfo(engine);
      start.UseShellExecute = false;
      start.WorkingDirectory = Path.GetDirectoryName(engine);
      start.Arguments = "--user-data-dir=\"" + profile + "\" --no-first-run --no-default-browser-check" +
        " --ebb-edge" +
        (Array.IndexOf(args, "--incognito") >= 0 ? " --incognito" : "") +
        (Array.IndexOf(args, "--restore-last-session") >= 0 ? " --restore-last-session" : "") +
        (Array.IndexOf(args, "--fullscreen") >= 0 ? " --start-fullscreen" :
          Array.IndexOf(args, "--windowed") >= 0 ? "" : " --start-maximized");
      foreach (var arg in args) {
        Uri link;
        if (Uri.TryCreate(arg, UriKind.Absolute, out link) &&
            (link.Scheme == Uri.UriSchemeHttp || link.Scheme == Uri.UriSchemeHttps) &&
            String.IsNullOrEmpty(link.UserInfo))
          start.Arguments += " \"" + link.AbsoluteUri.Replace("\"","%22") + "\"";
      }
      using (var engineProcess = Process.Start(start)) {
        if (engineProcess == null) throw new InvalidOperationException("Could not start Chromium.");
      }
      return 0;
    } catch(Exception ex) {
      MessageBox.Show(ex.Message, "ebb", MessageBoxButtons.OK, MessageBoxIcon.Error);
      return 1;
    }
  }
}


