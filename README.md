# 🏠 Haushaltsplaner – Franzi & Sven

Interaktiver Wochenplaner für den Haushalt mit Geräte-Sync über GitHub Gist.

## 🚀 Deployment-Anleitung (GitHub + Netlify)

### Schritt 1: GitHub Repository erstellen

1. Gehe zu [github.com/new](https://github.com/new)
2. Repository-Name: `haushaltsplaner`
3. Visibility: **Private** (empfohlen)
4. Klick auf **Create repository**

### Schritt 2: Code hochladen

**Option A – Per Drag & Drop (einfachste Methode):**
1. Lade diesen Ordner als ZIP herunter
2. Entpacke die ZIP-Datei
3. Gehe auf dein neues Repository auf GitHub
4. Klicke auf **uploading an existing file**
5. Ziehe ALLE Dateien und Ordner per Drag & Drop rein
6. Klick **Commit changes**

**Option B – Per Terminal (falls Git installiert):**
```bash
cd haushaltsplaner
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/DEIN-USERNAME/haushaltsplaner.git
git push -u origin main
```

### Schritt 3: Netlify verbinden

1. Gehe zu [app.netlify.com](https://app.netlify.com) (kostenloser Account reicht)
2. Klick **Add new site** → **Import an existing project**
3. Wähle **GitHub** und autorisiere Netlify
4. Wähle dein Repository `haushaltsplaner`
5. Build-Einstellungen (sollten automatisch erkannt werden):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
6. Klick **Deploy site**

### Schritt 4: Fertig! 🎉

- Netlify gibt dir eine URL wie `https://dein-name.netlify.app`
- Jede Änderung die du auf GitHub pushst, wird automatisch deployed
- Optional: Unter **Domain settings** kannst du eine eigene Domain verbinden

## 🔄 Geräte-Sync einrichten

Damit Franzi und Sven denselben Plan sehen:

1. Gehe zu [GitHub Token erstellen](https://github.com/settings/tokens/new?scopes=gist&description=Haushaltsplaner)
2. Setze den Haken bei **gist** → Generate token
3. Kopiere den Token
4. Auf der Webseite: **Geräte-Sync** öffnen → Token einfügen → **Speichern**
5. Gist-ID wird automatisch angezeigt
6. Auf dem zweiten Gerät: Token + Gist-ID eingeben → **Laden**
7. **Auto-Sync** aktivieren = Änderungen werden automatisch gespeichert

## 📱 Nutzung

- **Desktop**: Zwei Spalten nebeneinander (Franzi & Sven)
- **Mobil**: Tab-Umschalter zwischen den Personen
- **Tagesziel**: 15 Minuten pro Person
- Aufgaben können aus Vorlagen gewählt oder selbst erstellt werden
