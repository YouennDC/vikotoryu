package com.vikotoryu.jeu;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Keeps the game up to date without reinstalling the app. No Android class here, so it can be tested on a computer.
 * version.txt: "viko VERSION SHELL", then one line of notes, then "sha256 size path" for each file.
 * Files are stored under their fingerprint; the new list is written last, so an interrupted download changes nothing.
 */
public class Updater {
    public static final int SHELL = 2;                              // raised when the app itself, not the game, must change
    public interface Bundle { InputStream open(String path) throws IOException; }
    public static class Pack {
        public int version, shell; public String notes = ""; public final Map<String, String> files = new HashMap<String, String>(); public final Map<String, Integer> sizes = new HashMap<String, Integer>();
        static Pack read(String text) {
            String[] l = text.split("\n"); String[] h = l[0].trim().split(" "); if (l.length < 4 || !h[0].equals("viko")) return null;
            try {
                Pack p = new Pack(); p.version = Integer.parseInt(h[1]); p.shell = Integer.parseInt(h[2]); p.notes = l[1].trim();
                for (int i = 2; i < l.length; i++) { String[] f = l[i].trim().split(" ", 3); if (f.length < 3) continue; if (!f[0].matches("[0-9a-f]{64}") || !f[2].matches("[A-Za-z0-9_./-]+") || f[2].contains("..")) return null; p.files.put(f[2], f[0]); p.sizes.put(f[2], Integer.parseInt(f[1])); }
                return p.files.containsKey("index.html") ? p : null;
            } catch (NumberFormatException e) { return null; }
        }
    }
    private final File dir; private final Bundle bundle; private final String base; private final Pack born; private Pack live;
    public Pack found;                                              // the last list seen online

    public Updater(File dir, Bundle bundle, String base) throws IOException {
        this.dir = dir; this.bundle = bundle; this.base = base; new File(dir, "blob").mkdirs(); born = Pack.read(new String(all(bundle.open("version.txt")), "UTF-8")); choose();
    }
    public int version() { return live.version; }

    /** Which version to play. One that failed to reach its title screen twice is set aside. */
    public synchronized void choose() {
        live = born; Pack p = stored(); if (p == null || p.version <= born.version || p.shell > SHELL || p.version == number("bad")) return;
        int tries = number("tries"); if (tries >= 2) { write("bad", p.version); write("tries", 0); return; }
        for (Map.Entry<String, String> f : p.files.entrySet()) if (!f.getValue().equals(born.files.get(f.getKey())) && !blob(f.getValue()).exists()) return;
        write("tries", tries + 1); live = p;
    }
    public void ready() { write("tries", 0); }                      // the title screen is up: this version works

    public InputStream open(String path) throws IOException {
        String sha = live.files.get(path); if (sha == null) throw new IOException(path);
        return sha.equals(born.files.get(path)) ? bundle.open(path) : new FileInputStream(blob(sha));
    }

    /** Returns "ready", "shell", "same" or "offline". Slow: never call it on the main thread. */
    public synchronized String check() {
        try {
            Pack p = Pack.read(new String(get("version.txt?t=" + System.currentTimeMillis(), 200000), "UTF-8")); if (p == null) return "offline"; found = p;
            if (p.shell > SHELL) return "shell";
            if (p.version <= live.version || p.version == number("bad")) return "same";
            Pack s = stored(); if (s != null && s.version == p.version && whole(p)) return "ready";
            Set<String> have = new HashSet<String>(born.files.values());
            for (Map.Entry<String, String> f : p.files.entrySet()) {
                String sha = f.getValue(); if (have.contains(sha) && sha.equals(born.files.get(f.getKey()))) continue; if (blob(sha).exists()) continue;
                byte[] b = get("game/" + f.getKey() + "?v=" + p.version, p.sizes.get(f.getKey()) + 1); if (!sha(b).equals(sha)) return "offline";      // the server still holds the old file: next time
                put(blob(sha), b);
            }
            StringBuilder t = new StringBuilder("viko " + p.version + " " + p.shell + "\n" + p.notes + "\n"); for (String k : p.files.keySet()) t.append(p.files.get(k)).append(' ').append(p.sizes.get(k)).append(' ').append(k).append('\n');
            put(new File(dir, "version.txt"), t.toString().getBytes("UTF-8")); write("tries", 0);
            Set<String> keep = new HashSet<String>(p.files.values()); keep.addAll(live.files.values()); File[] old = new File(dir, "blob").listFiles(); if (old != null) for (File o : old) if (!keep.contains(o.getName())) o.delete();
            return "ready";
        } catch (IOException e) { return "offline"; }
    }

    private boolean whole(Pack p) { for (Map.Entry<String, String> f : p.files.entrySet()) if (!f.getValue().equals(born.files.get(f.getKey())) && !blob(f.getValue()).exists()) return false; return true; }
    private Pack stored() { try { return Pack.read(new String(all(new FileInputStream(new File(dir, "version.txt"))), "UTF-8")); } catch (IOException e) { return null; } }
    private File blob(String sha) { return new File(new File(dir, "blob"), sha); }
    private int number(String name) { try { return Integer.parseInt(new String(all(new FileInputStream(new File(dir, name))), "UTF-8").trim()); } catch (Exception e) { return 0; } }
    private void write(String name, int v) { try { put(new File(dir, name), String.valueOf(v).getBytes("UTF-8")); } catch (IOException ignored) { } }
    private void put(File f, byte[] b) throws IOException { File t = new File(f.getPath() + ".part"); FileOutputStream o = new FileOutputStream(t); try { o.write(b); o.getFD().sync(); } finally { o.close(); } if (!t.renameTo(f)) throw new IOException("rename"); }
    private byte[] get(String path, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + path).openConnection(); c.setConnectTimeout(8000); c.setReadTimeout(15000); c.setUseCaches(false);
        try { if (c.getResponseCode() != 200) throw new IOException("http " + c.getResponseCode()); byte[] b = all(c.getInputStream()); if (b.length > max) throw new IOException("size"); return b; } finally { c.disconnect(); }
    }
    static byte[] all(InputStream in) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toByteArray(); } finally { in.close(); } }
    static String sha(byte[] b) throws IOException { try { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException("sha"); } }
}
