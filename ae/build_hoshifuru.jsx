/*
 * HOSHIFURU — "Before the Star Falls"
 * Native After Effects build script (ExtendScript, ASCII only).
 * Run:  AfterFX.exe -r <path-to-repo>\ae\build_hoshifuru.jsx
 */
(function () {
    // Resolve from this script's own location so the project is portable.
    var ROOT = (new File($.fileName)).parent.parent.fsName.replace(/\\/g, "/");
    var LOGPATH = ROOT + "/ae/build.log";
    var lf = new File(LOGPATH);
    lf.encoding = "UTF-8";
    lf.open("w"); lf.writeln("HOSHIFURU BUILD " + (new Date()).toString()); lf.close();
    function log(s) {
        var f = new File(LOGPATH); f.encoding = "UTF-8"; f.open("a"); f.writeln(s); f.close();
    }
    var W = 1920, H = 1080, FPS = 30;
    var assets = {};
    var project = null;
    var compFolder = null, mediaFolder = null;

    function C(hex, a) {
        var r = parseInt(hex.substr(0, 2), 16) / 255;
        var g = parseInt(hex.substr(2, 2), 16) / 255;
        var b = parseInt(hex.substr(4, 2), 16) / 255;
        return [r, g, b, a === undefined ? 1 : a];
    }
    function T(layer, name) { return layer.property("ADBE Transform Group").property(name); }
    function P(layer) { return T(layer, "ADBE Position"); }
    function S(layer) { return T(layer, "ADBE Scale"); }
    function R(layer) { return T(layer, "ADBE Rotate Z"); }
    function O(layer) { return T(layer, "ADBE Opacity"); }
    function linearAll(prop) {
        for (var i = 1; i <= prop.numKeys; i++) {
            try { prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); } catch (e) {}
        }
    }
    function easeAll(prop) {
        for (var i = 1; i <= prop.numKeys; i++) {
            try { prop.setInterpolationTypeAtKey(i, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER); } catch (e1) {}
            try { prop.setTemporalAutoBezierAtKey(i, true); } catch (e2) {}
        }
    }
    function keys(prop, arr, mode) {
        for (var i = 0; i < arr.length; i++) prop.setValueAtTime(arr[i][0], arr[i][1]);
        if (mode === "smooth") easeAll(prop); else if (mode === "linear") linearAll(prop);
    }
    function fkeys(layer, arr) { keys(O(layer), arr, "linear"); }
    function reveal(layer, t0, dur, dx, dy, scaleFrom) {
        var pp = P(layer), base = pp.value;
        pp.setValueAtTime(t0, [base[0] + dx, base[1] + dy]);
        pp.setValueAtTime(t0 + dur, base);
        easeAll(pp);
        if (scaleFrom !== null && scaleFrom !== undefined) {
            var sp = S(layer), bs = sp.value;
            var endS = bs[0];
            sp.setValueAtTime(t0, [scaleFrom, scaleFrom]);
            sp.setValueAtTime(t0 + dur, [endS, endS]);
            easeAll(sp);
        }
        O(layer).setValueAtTime(t0, 0);
        O(layer).setValueAtTime(t0 + dur * 0.68, 100);
        O(layer).setValueAtTime(t0 + dur, 100);
        linearAll(O(layer));
    }
    function importOne(file, key, folder) {
        var item = project.importFile(new ImportOptions(file));
        item.name = "HOSHI_" + key;
        item.parentFolder = folder;
        assets[key] = item;
    }
    function importDir(rel, prefix) {
        var folder = new Folder(ROOT + rel);
        var files = folder.getFiles("*.png");
        for (var i = 0; i < files.length; i++) {
            var base = files[i].name.replace(/\.png$/i, "");
            importOne(files[i], prefix + base, mediaFolder);
        }
        return files.length;
    }
    function addPic(c, key, cx, cy, scalePct, nm) {
        var item = assets[key];
        if (!item) throw new Error("Missing imported asset: " + key);
        var layer = c.layers.add(item);
        layer.name = nm || key;
        var tr = layer.property("ADBE Transform Group");
        tr.property("ADBE Anchor Point").setValue([item.width / 2, item.height / 2]);
        tr.property("ADBE Position").setValue([cx, cy]);
        tr.property("ADBE Scale").setValue([scalePct, scalePct]);
        layer.startTime = 0; layer.inPoint = 0; layer.outPoint = c.duration;
        return layer;
    }
    // place by top-left in the 1920x1080 design space
    function art(c, key, left, top, scalePct) {
        var item = assets[key], sc = scalePct === undefined ? 100 : scalePct;
        return addPic(c, key, left + item.width * sc / 200, top + item.height * sc / 200, sc);
    }
    function overlay(c, key, opacityPct, nm) {
        var layer = addPic(c, "ov_" + key, W / 2, H / 2, 100, nm || ("OVERLAY / " + key));
        if (opacityPct !== undefined) O(layer).setValue(opacityPct);
        return layer;
    }
    function newComp(name, dur) {
        var c = project.items.addComp(name, W, H, 1, dur, FPS);
        c.parentFolder = compFolder;
        c.bgColor = [0.015, 0.015, 0.04];
        c.motionBlur = false;
        c.frameBlending = false;
        return c;
    }
    function newShape(c, name, cx, cy) {
        var l = c.layers.addShape();
        l.name = name;
        var tr = l.property("ADBE Transform Group");
        tr.property("ADBE Anchor Point").setValue([0, 0]);
        tr.property("ADBE Position").setValue([cx, cy]);
        tr.property("ADBE Scale").setValue([100, 100]);
        l.inPoint = 0; l.outPoint = c.duration;
        return l;
    }
    function addPolygon(layer, name, verts, fill) {
        var root = layer.property("ADBE Root Vectors Group");
        var g = root.addProperty("ADBE Vector Group"); g.name = name;
        var vg = g.property("ADBE Vectors Group");
        var p = vg.addProperty("ADBE Vector Shape - Group");
        var sh = new Shape(), z = [];
        for (var i = 0; i < verts.length; i++) z.push([0, 0]);
        sh.vertices = verts; sh.inTangents = z; sh.outTangents = z; sh.closed = true;
        p.property("ADBE Vector Shape").setValue(sh);
        var f = vg.addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(fill);
    }
    function addRingShape(layer, name, diameter, color, strokeW) {
        var root = layer.property("ADBE Root Vectors Group");
        var g = root.addProperty("ADBE Vector Group"); g.name = name;
        var vg = g.property("ADBE Vectors Group");
        var e = vg.addProperty("ADBE Vector Shape - Ellipse");
        e.property("ADBE Vector Ellipse Size").setValue([diameter, diameter]);
        e.property("ADBE Vector Ellipse Position").setValue([0, 0]);
        var s = vg.addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(color);
        s.property("ADBE Vector Stroke Width").setValue(strokeW);
    }
    function rand(i, salt) {
        var v = Math.sin((i + 1) * 12.9898 + salt * 78.233 + 3.17) * 43758.5453;
        return v - Math.floor(v);
    }
    // Radial fan of tapered polygon beams, vertices local to (cx,cy).
    function addFan(c, name, cx, cy, count, rInMin, rInMax, lenMin, lenMax,
                    wInMin, wInMax, wOutMin, wOutMax, palette, alphaMin, alphaMax, salt) {
        var layer = newShape(c, name, cx, cy);
        for (var i = 0; i < count; i++) {
            var a = (i / count) * Math.PI * 2 + (rand(i, salt + 1) - 0.5) * 0.14;
            var r0 = rInMin + (rInMax - rInMin) * rand(i, salt + 2);
            var r1 = r0 + lenMin + (lenMax - lenMin) * rand(i, salt + 3);
            var w0 = wInMin + (wInMax - wInMin) * rand(i, salt + 4);
            var w1 = wOutMin + (wOutMax - wOutMin) * rand(i, salt + 5);
            var ca = Math.cos(a), sa = Math.sin(a);
            var nx = -sa, ny = ca;
            var verts = [
                [r0 * ca - w0 * nx, r0 * sa - w0 * ny],
                [r0 * ca + w0 * nx, r0 * sa + w0 * ny],
                [r1 * ca + w1 * nx, r1 * sa + w1 * ny],
                [r1 * ca - w1 * nx, r1 * sa - w1 * ny]
            ];
            var col = palette[Math.floor(rand(i, salt + 6) * palette.length) % palette.length];
            var al = alphaMin + (alphaMax - alphaMin) * rand(i, salt + 7);
            addPolygon(layer, "beam_" + i, verts, [col[0], col[1], col[2], al]);
        }
        return layer;
    }
    function addSweepMask(layer, t0, t1, width, slant, featherX, featherY) {
        var itemW = layer.source.width, itemH = layer.source.height;
        var mask = layer.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        mask.name = "moving highlight band";
        function shapeAt(cx) {
            var sh = new Shape();
            sh.vertices = [
                [cx - width / 2 + slant / 2, 0],
                [cx + width / 2 + slant / 2, 0],
                [cx + width / 2 - slant / 2, itemH],
                [cx - width / 2 - slant / 2, itemH]
            ];
            sh.inTangents = [[0, 0], [0, 0], [0, 0], [0, 0]];
            sh.outTangents = [[0, 0], [0, 0], [0, 0], [0, 0]];
            sh.closed = true;
            return sh;
        }
        var mp = mask.property("ADBE Mask Shape");
        mp.setValueAtTime(t0, shapeAt(-width * 1.8));
        mp.setValueAtTime(t1, shapeAt(itemW + width * 1.8));
        linearAll(mp);
        mask.property("ADBE Mask Feather").setValue([featherX, featherY]);
    }
    function addMarker(c, t, text, dur) {
        try { c.markerProperty.setValueAtTime(t, new MarkerValue(text)); } catch (e) {}
    }

    // =====================================================================
    // SHOT 01 / MIDNIGHT — key visual, opening push, serif statement
    // =====================================================================
    function buildShot01() {
        var D = 1.6, c = newComp("02 · MIDNIGHT", D);
        var bg = addPic(c, "bg_keyvisual", 960, 650, 125, "KEY VISUAL / opening push");
        keys(S(bg), [[0, [125, 125]], [D, [133, 133]]], "smooth");
        keys(P(bg), [[0, [960, 650]], [D, [972, 661]]], "smooth");
        overlay(c, "grad_left", 55, "GRADE / left shadow");
        overlay(c, "grad_cinema", 72, "GRADE / cinema matte");
        overlay(c, "vignette", 80, "GRADE / vignette");

        var sp = addPic(c, "ov_spark", 892, 377, 150, "LIGHT / comet bloom");
        sp.blendingMode = BlendingMode.ADD;
        fkeys(sp, [[0, 0], [0.28, 68], [0.7, 44], [1.08, 76], [D, 48]]);
        keys(R(sp), [[0, 0], [D, 18]], "linear");
        keys(S(sp), [[0, [132, 132]], [0.6, [154, 154]], [D, [166, 166]]], "smooth");
        var sp2 = addPic(c, "ov_spark_cyan", 1320, 130, 50, "LIGHT / ice glint");
        sp2.blendingMode = BlendingMode.ADD;
        fkeys(sp2, [[0, 0], [0.36, 0], [0.54, 78], [0.72, 25], [0.94, 64], [D, 0]]);
        keys(R(sp2), [[0, -8], [D, 24]], "linear");
        var sh1 = addPic(c, "ov_shard_0", 1630, 58, 30, "PARALLAX / cyan shard");
        keys(P(sh1), [[0, [1636, 42]], [D, [1466, 206]]], "smooth");
        keys(R(sh1), [[0, -22], [D, 16]], "smooth");
        keys(S(sh1), [[0, [28, 28]], [D, [40, 40]]], "smooth");
        fkeys(sh1, [[0, 0], [0.22, 52], [1.15, 68], [D, 36]]);
        var sh2 = addPic(c, "ov_shard_1", 1110, 92, 22, "PARALLAX / rose shard");
        keys(P(sh2), [[0, [1112, 84]], [D, [1038, 238]]], "smooth");
        keys(R(sh2), [[0, 26], [D, -14]], "smooth");
        fkeys(sh2, [[0, 0], [0.46, 0], [0.72, 72], [1.1, 48], [D, 18]]);

        var lab = art(c, "s1_label", 132, 268);
        reveal(lab, 0.06, 0.32, -16, 0, null);
        var main = art(c, "s1_main", 120, 300);
        reveal(main, 0.16, 0.44, 0, 28, 106);
        var en = art(c, "s1_en", 132, 742);
        reveal(en, 0.68, 0.30, 0, 12, null);
        addMarker(c, 0.0, "MIDNIGHT / fade from black");
        addMarker(c, 0.16, "line 1 enters / star glint");
        addMarker(c, 0.68, "English subtitle in");
        return c;
    }

    // =====================================================================
    // SHOT 02 / THE CALL — extreme close-up + RGB-split statement
    // =====================================================================
    function buildShot02() {
        var D = 1.6, c = newComp("03 · THE CALL", D);
        var bg = addPic(c, "bg_awakening", 960, 540, 125, "AWAKENING / slow push-in");
        keys(S(bg), [[0, [125, 125]], [D, [137, 137]]], "smooth");
        keys(P(bg), [[0, [960, 540]], [D, [941, 556]]], "smooth");
        overlay(c, "grad_left", 52, "GRADE / left shadow");
        overlay(c, "grad_bottom", 30, "GRADE / bottom shadow");
        overlay(c, "vignette", 80, "GRADE / vignette");

        var sp = addPic(c, "ov_spark", 312, 154, 120, "LIGHT / comet flare");
        sp.blendingMode = BlendingMode.ADD;
        fkeys(sp, [[0, 78], [0.18, 64], [0.46, 92], [0.78, 58], [1.16, 86], [D, 62]]);
        keys(R(sp), [[0, -10], [D, 12]], "linear");
        var sp2 = addPic(c, "ov_spark_pink", 470, 480, 34, "LIGHT / drifting mote");
        sp2.blendingMode = BlendingMode.ADD;
        fkeys(sp2, [[0, 0], [0.30, 70], [0.58, 20], [0.9, 56], [D, 0]]);
        keys(P(sp2), [[0, [488, 466]], [D, [446, 520]]], "smooth");
        var sh = addPic(c, "ov_shard_0", 565, 210, 23, "PARALLAX / drifting ice");
        keys(P(sh), [[0, [560, 186]], [D, [588, 256]]], "smooth");
        keys(R(sh), [[0, -18], [D, 22]], "smooth");
        fkeys(sh, [[0, 0], [0.36, 46], [1.1, 66], [D, 33]]);

        // chroma ghosts converge behind the ivory title
        var baseMain = art(c, "s2_cyan", 104, 322);
        var bx = P(baseMain).value[0], by = P(baseMain).value[1];
        baseMain.name = "TYPE / cyan chroma ghost";
        var gCyan = baseMain;
        keys(P(gCyan), [[0.02, [bx - 48, by + 6]], [0.18, [bx - 16, by + 2]], [0.38, [bx - 7, by]],
                        [0.62, [bx - 18, by - 1]], [0.69, [bx - 6, by]], [1.5, [bx - 8, by]], [D, [bx - 12, by]]], "linear");
        fkeys(gCyan, [[0, 0], [0.08, 0], [0.2, 78], [0.52, 60], [1.25, 48], [D, 38]]);
        var gMag = art(c, "s2_magenta", 104, 322);
        gMag.name = "TYPE / magenta chroma ghost";
        keys(P(gMag), [[0.02, [bx + 48, by - 5]], [0.2, [bx + 13, by + 1]], [0.42, [bx + 7, by]],
                       [0.62, [bx + 19, by + 1]], [0.69, [bx + 7, by]], [1.5, [bx + 9, by]], [D, [bx + 13, by]]], "linear");
        fkeys(gMag, [[0, 0], [0.08, 0], [0.22, 74], [0.52, 58], [1.25, 46], [D, 38]]);
        var main = art(c, "s2_main", 104, 322);
        reveal(main, 0.08, 0.38, 0, 22, 108);
        var lab = art(c, "s2_label", 112, 282);
        reveal(lab, 0.24, 0.34, -16, 0, null);
        var zh = art(c, "s2_zh", 114, 811);
        reveal(zh, 0.47, 0.32, 0, 15, null);
        var en = art(c, "s2_en", 114, 891);
        reveal(en, 0.61, 0.30, 0, 10, null);
        addMarker(c, 0.0, "HEARTBEAT / close-up push");
        addMarker(c, 0.1, "RGB split hit");
        addMarker(c, 0.62, "micro glitch");
        return c;
    }

    // =====================================================================
    // SHOT 03 / THE PROMISE — pull-back, floating shards, gentle ghosting
    // =====================================================================
    function buildShot03() {
        var D = 1.6, c = newComp("04 · THE PROMISE", D);
        var bg = addPic(c, "bg_keyvisual", 905, 672, 134, "KEY VISUAL / promise pull-back");
        keys(S(bg), [[0, [134, 134]], [D, [127, 127]]], "smooth");
        keys(P(bg), [[0, [905, 672]], [D, [960, 650]]], "smooth");
        overlay(c, "grad_left", 68, "GRADE / left shadow");
        overlay(c, "grad_cinema", 55, "GRADE / cinema matte");
        overlay(c, "vignette", 80, "GRADE / vignette");

        var sp = addPic(c, "ov_spark", 858, 376, 112, "LIGHT / answering star");
        sp.blendingMode = BlendingMode.ADD;
        fkeys(sp, [[0, 68], [0.22, 78], [0.5, 56], [0.83, 88], [1.18, 60], [D, 72]]);
        keys(R(sp), [[0, 0], [D, 12]], "linear");
        var sp2 = addPic(c, "ov_spark_cyan", 1566, 152, 42, "LIGHT / upper spark");
        sp2.blendingMode = BlendingMode.ADD;
        fkeys(sp2, [[0, 0], [0.18, 0], [0.42, 72], [0.64, 20], [0.9, 60], [D, 16]]);
        keys(R(sp2), [[0, 10], [D, -22]], "linear");
        var sh1 = addPic(c, "ov_shard_0", 1580, 110, 24, "PARALLAX / cyan shard");
        keys(P(sh1), [[0, [1588, 86]], [D, [1510, 206]]], "smooth");
        keys(R(sh1), [[0, -12], [D, 24]], "smooth");
        fkeys(sh1, [[0, 0], [0.2, 50], [0.85, 63], [D, 30]]);
        var sh2 = addPic(c, "ov_shard_1", 1790, 522, 28, "PARALLAX / rose shard");
        keys(P(sh2), [[0, [1806, 502]], [D, [1716, 598]]], "smooth");
        keys(R(sh2), [[0, 18], [D, -20]], "smooth");
        fkeys(sh2, [[0, 0], [0.36, 0], [0.6, 60], [1.05, 44], [D, 16]]);

        var gC = art(c, "s3_cyan", 116, 304);
        var bx = P(gC).value[0], by = P(gC).value[1];
        gC.name = "TYPE / cyan echo";
        keys(P(gC), [[0.03, [bx - 32, by + 1]], [0.23, [bx - 8, by]], [0.75, [bx - 6, by]], [D, [bx - 5, by]]], "linear");
        fkeys(gC, [[0, 0], [0.1, 0], [0.24, 44], [0.7, 32], [D, 25]]);
        var gR = art(c, "s3_rose", 116, 304);
        gR.name = "TYPE / rose echo";
        keys(P(gR), [[0.03, [bx + 32, by + 1]], [0.23, [bx + 8, by]], [0.75, [bx + 6, by]], [D, [bx + 5, by]]], "linear");
        fkeys(gR, [[0, 0], [0.1, 0], [0.24, 44], [0.7, 30], [D, 24]]);
        var main = art(c, "s3_main", 116, 304);
        reveal(main, 0.08, 0.40, 0, 24, 104);
        var lab = art(c, "s3_label", 126, 270);
        reveal(lab, 0.12, 0.34, -14, 0, null);
        var zh = art(c, "s3_zh", 124, 704);
        reveal(zh, 0.40, 0.32, 0, 16, null);
        var en = art(c, "s3_en", 124, 796);
        reveal(en, 0.55, 0.30, 0, 11, null);
        addMarker(c, 0.0, "PULL BACK / promise");
        addMarker(c, 0.08, "first line lands");
        addMarker(c, 0.40, "subtitle lands");
        return c;
    }

    // =====================================================================
    // SHOT 04 / RUN — speed-line burst, shock rings, gold action wordmark
    // =====================================================================
    function buildShot04() {
        var D = 1.6, c = newComp("05 · RUN", D);
        var bg = addPic(c, "bg_leap", 960, 540, 126, "LEAP / rack-focus push");
        keys(S(bg), [[0, [126, 126]], [D, [153, 153]]], "smooth");
        keys(P(bg), [[0, [960, 540]], [D, [930, 566]]], "smooth");
        overlay(c, "grad_bottom", 60, "GRADE / bottom shadow");
        overlay(c, "grad_left", 16, "GRADE / side shade");
        overlay(c, "vignette", 80, "GRADE / vignette");

        // expanding shock rings, built as stroked native ellipses
        var ring1 = newShape(c, "FX / cyan shock ring", 910, 560);
        addRingShape(ring1, "ring", 820, C("70F5FF", 0.82), 6);
        ring1.blendingMode = BlendingMode.ADD;
        keys(S(ring1), [[0, [12, 12]], [0.52, [214, 214]]], "smooth");
        fkeys(ring1, [[0, 0], [0.04, 94], [0.28, 46], [0.52, 0]]);
        var ring2 = newShape(c, "FX / magenta shock ring", 910, 560);
        addRingShape(ring2, "ring", 680, C("FF5DA8", 0.78), 5);
        ring2.blendingMode = BlendingMode.ADD;
        keys(S(ring2), [[0.06, [16, 16]], [0.64, [226, 226]]], "smooth");
        fkeys(ring2, [[0, 0], [0.07, 0], [0.12, 72], [0.38, 36], [0.64, 0]]);

        // native radial speed lines around the impact star
        var pal = [C("8FEAFF"), C("FF6BC2"), C("FFE4B2"), C("BD9DFF"), C("FFFFFF")];
        var speed = addFan(c, "FX / radial speed streaks", 1256, 420, 46,
                           270, 660, 440, 1080, 0.8, 2.3, 2.0, 9.0, pal, 0.14, 0.42, 4.2);
        speed.blendingMode = BlendingMode.ADD;
        keys(S(speed), [[0, [82, 82]], [D, [130, 130]]], "smooth");
        keys(R(speed), [[0, -2], [D, 10]], "linear");
        fkeys(speed, [[0, 94], [0.06, 64], [0.16, 98], [0.30, 72], [0.45, 90], [0.75, 55], [1.1, 80], [1.36, 48], [D, 30]]);

        var speed2 = addFan(c, "FX / fine white speed needles", 1256, 420, 28,
                            560, 900, 280, 740, 0.45, 1.25, 0.8, 2.6,
                            [C("DFF8FF"), C("FFFFFF"), C("FFE9D2")], 0.22, 0.6, 8.7);
        speed2.blendingMode = BlendingMode.ADD;
        keys(S(speed2), [[0, [94, 94]], [D, [123, 123]]], "smooth");
        keys(R(speed2), [[0, 0], [D, -8]], "linear");
        fkeys(speed2, [[0, 78], [0.1, 48], [0.28, 90], [0.42, 38], [0.6, 66], [0.95, 28], [1.3, 54], [D, 20]]);

        // flying glass parallax
        var sh1 = addPic(c, "ov_shard_1", 1660, 760, 30, "PARALLAX / rose glass");
        keys(P(sh1), [[0, [1740, 640]], [D, [1530, 910]]], "smooth");
        keys(R(sh1), [[0, 8], [D, -28]], "smooth");
        fkeys(sh1, [[0, 0], [0.12, 64], [0.8, 54], [D, 22]]);
        var sh2 = addPic(c, "ov_shard_0", 650, 380, 24, "PARALLAX / ice glass");
        keys(P(sh2), [[0, [610, 330]], [D, [720, 470]]], "smooth");
        keys(R(sh2), [[0, -20], [D, 26]], "smooth");
        fkeys(sh2, [[0, 0], [0.18, 60], [0.85, 42], [D, 12]]);
        var sh3 = addPic(c, "ov_shard_1", 1788, 330, 22, "PARALLAX / far rose glass");
        keys(P(sh3), [[0, [1830, 276]], [D, [1660, 390]]], "smooth");
        keys(R(sh3), [[0, 22], [D, -8]], "smooth");
        fkeys(sh3, [[0, 0], [0.3, 62], [D, 40]]);

        // wordmark: ghosts first, main gold on top, all sharing a -6 degree lean
        var mainCx = 1276, mainCy = 790;
        var cGhost = addPic(c, "s4_cyan", mainCx - 46, mainCy + 8, 100, "TYPE / cyan speed ghost");
        var mGhost = addPic(c, "s4_magenta", mainCx + 44, mainCy + 5, 100, "TYPE / magenta speed ghost");
        var main = addPic(c, "s4_main", mainCx, mainCy, 100, "TYPE / KAKERO gold wordmark");
        var gl = [cGhost, mGhost, main];
        for (var gi = 0; gi < gl.length; gi++) {
            var L = gl[gi];
            keys(R(L), [[0.03, -10], [0.22, -6.6], [0.42, -6], [D, -5.2]], "smooth");
        }
        keys(P(cGhost), [[0.03, [mainCx - 58, mainCy + 14]], [0.24, [mainCx - 12, mainCy + 3]],
                         [0.55, [mainCx - 11, mainCy + 2]], [0.62, [mainCx - 30, mainCy + 10]],
                         [0.68, [mainCx - 9, mainCy + 3]], [1.28, [mainCx - 10, mainCy + 3]], [D, [mainCx - 15, mainCy + 5]]], "linear");
        keys(P(mGhost), [[0.03, [mainCx + 54, mainCy - 5]], [0.24, [mainCx + 10, mainCy + 3]],
                         [0.55, [mainCx + 10, mainCy + 2]], [0.62, [mainCx + 29, mainCy - 3]],
                         [0.68, [mainCx + 8, mainCy + 2]], [1.28, [mainCx + 9, mainCy + 2]], [D, [mainCx + 14, mainCy + 4]]], "linear");
        keys(P(main), [[0.03, [mainCx + 4, mainCy + 18]], [0.24, [mainCx, mainCy + 2]], [0.44, [mainCx, mainCy]], [D, [mainCx - 4, mainCy - 2]]], "smooth");
        keys(S(cGhost), [[0.03, [182, 182]], [0.2, [110, 110]], [0.34, [101, 101]], [0.52, [100, 100]], [D, [105, 105]]], "smooth");
        keys(S(mGhost), [[0.03, [186, 186]], [0.2, [113, 113]], [0.34, [101, 101]], [0.52, [100, 100]], [D, [105, 105]]], "smooth");
        keys(S(main), [[0.03, [188, 188]], [0.2, [115, 115]], [0.34, [101, 101]], [0.52, [100, 100]], [D, [105, 105]]], "smooth");
        fkeys(cGhost, [[0.03, 0], [0.12, 76], [0.44, 62], [0.6, 72], [0.69, 52], [1.25, 42], [D, 34]]);
        fkeys(mGhost, [[0.03, 0], [0.12, 76], [0.44, 64], [0.6, 74], [0.69, 54], [1.25, 45], [D, 36]]);
        fkeys(main, [[0.02, 0], [0.13, 100], [D, 100]]);

        var en = art(c, "s4_en", 100, 864);
        reveal(en, 0.40, 0.30, 0, 12, null);
        var zh = art(c, "s4_zh", 102, 944);
        reveal(zh, 0.53, 0.30, 0, 11, null);

        // 3-frame additive flash at the hard cut, above everything
        var flash = addPic(c, "ov_spark", 1256, 420, 170, "FX / cut flash");
        flash.blendingMode = BlendingMode.ADD;
        fkeys(flash, [[0, 68], [0.07, 50], [0.16, 0]]);
        keys(S(flash), [[0, [130, 130]], [0.16, [215, 215]]], "linear");

        addMarker(c, 0.0, "RUN / cut + flash + shock ring");
        addMarker(c, 0.12, "KAKERO stamp lands on beat");
        addMarker(c, 0.62, "chroma twitch");
        return c;
    }

    // =====================================================================
    // SHOT 05 / STARFALL — prismatic fan, shockwaves, streak, climax type
    // =====================================================================
    function buildShot05() {
        var D = 1.6, c = newComp("06 · STARFALL", D);
        var bg = addPic(c, "bg_starfall", 960, 650, 126, "STARFALL / climax push");
        keys(S(bg), [[0, [126, 126]], [0.14, [133.5, 133.5]], [0.55, [132, 132]], [D, [138.5, 138.5]]], "smooth");
        keys(P(bg), [[0, [960, 650]], [0.14, [965, 646]], [0.4, [960, 651]], [D, [966, 658]]], "smooth");

        // prismatic ray fans (native polygons, ADD)
        var paletteA = [C("64EAFF"), C("FF5CB7"), C("FFBC66"), C("9C7BFF"), C("FFE8C8")];
        // Slender blades, never broad slabs: the artwork stays readable under the light.
        var rays = addFan(c, "FX / prismatic ray fan", 960, 610, 78,
                          80, 250, 270, 810, 0.8, 3.0, 0.2, 2.0, paletteA, 0.11, 0.32, 2.6);
        rays.blendingMode = BlendingMode.ADD;
        keys(S(rays), [[0, [72, 72]], [0.16, [108, 108]], [0.5, [103, 103]], [1.0, [114, 114]], [D, [121, 121]]], "smooth");
        keys(R(rays), [[0, -5], [D, 12]], "smooth");
        fkeys(rays, [[0, 70], [0.1, 96], [0.38, 56], [0.62, 86], [0.94, 52], [1.25, 72], [D, 40]]);
        var paletteB = [C("A6F5FF"), C("FF8DD6"), C("FFE8C2"), C("FFFFFF")];
        var rays2 = addFan(c, "FX / prismatic fine needles", 960, 610, 42,
                           240, 540, 260, 880, 0.35, 1.35, 0.08, 0.65, paletteB, 0.22, 0.60, 9.3);
        rays2.blendingMode = BlendingMode.ADD;
        keys(S(rays2), [[0, [82, 82]], [0.3, [108, 108]], [D, [122, 122]]], "smooth");
        keys(R(rays2), [[0, 5], [D, -9]], "smooth");
        fkeys(rays2, [[0, 76], [0.14, 92], [0.44, 48], [0.7, 78], [1.0, 38], [1.32, 60], [D, 26]]);

        // Wide, low-opacity aura turns the thin vectors into a breathing star flare.
        var aura = addPic(c, "ov_spark", 960, 610, 284, "LIGHT / wide prismatic aura");
        aura.blendingMode = BlendingMode.ADD;
        fkeys(aura, [[0, 48], [0.16, 66], [0.42, 34], [0.68, 56], [0.98, 32], [1.25, 46], [D, 26]]);
        keys(R(aura), [[0, -12], [D, 18]], "slow");

        // three shock rings born at the core
        var ringDefs = [
            [0.00, 0.62, 900, "74F3FF", 5.2, 92],
            [0.10, 0.62, 700, "FF66BD", 4.6, 72],
            [0.22, 0.62, 520, "FFD085", 3.8, 58]
        ];
        for (var ri = 0; ri < ringDefs.length; ri++) {
            var rd = ringDefs[ri];
            var ring = newShape(c, "FX / shock ring " + (ri + 1), 960, 610);
            addRingShape(ring, "ring", rd[2], C(rd[3], 0.82), rd[4]);
            ring.blendingMode = BlendingMode.ADD;
            keys(S(ring), [[rd[0], [14, 14]], [rd[0] + rd[1], [198, 198]]], "smooth");
            fkeys(ring, [[rd[0], 0], [rd[0] + 0.045, rd[5]], [rd[0] + rd[1] * 0.45, rd[5] * 0.42], [rd[0] + rd[1], 0]]);
        }

        // light bloom + anamorphic streak centred on the star
        var bloom = addPic(c, "ov_spark", 960, 610, 168, "LIGHT / core bloom");
        bloom.blendingMode = BlendingMode.ADD;
        fkeys(bloom, [[0, 64], [0.16, 86], [0.42, 54], [0.68, 80], [0.98, 50], [1.25, 68], [D, 42]]);
        keys(R(bloom), [[0, 0], [D, 24]], "linear");
        var streak = addPic(c, "ov_streak", 960, 610, 100, "LIGHT / anamorphic flare");
        streak.blendingMode = BlendingMode.ADD;
        keys(S(streak), [[0, [18, 86]], [0.22, [196, 100]], [0.62, [208, 100]], [D, [236, 100]]], "smooth");
        fkeys(streak, [[0, 0], [0.06, 92], [0.27, 56], [0.5, 88], [0.78, 60], [1.12, 82], [D, 46]]);
        var vstreak = addPic(c, "ov_streak", 960, 610, 100, "LIGHT / vertical prismatic flare");
        vstreak.blendingMode = BlendingMode.ADD;
        R(vstreak).setValue(90);
        keys(S(vstreak), [[0, [12, 80]], [0.28, [96, 100]], [0.7, [106, 100]], [D, [126, 100]]], "smooth");
        fkeys(vstreak, [[0, 0], [0.1, 46], [0.4, 30], [0.8, 42], [D, 30]]);

        // foreground glass
        var sh1 = addPic(c, "ov_shard_1", 1320, 384, 30, "PARALLAX / rose shard 1");
        keys(P(sh1), [[0, [1268, 356]], [D, [1380, 300]]], "smooth");
        keys(R(sh1), [[0, -18], [D, 25]], "smooth");
        fkeys(sh1, [[0, 0], [0.14, 68], [0.9, 56], [D, 28]]);
        var sh2 = addPic(c, "ov_shard_0", 720, 760, 34, "PARALLAX / ice shard");
        keys(P(sh2), [[0, [770, 708]], [D, [668, 830]]], "smooth");
        keys(R(sh2), [[0, 14], [D, -24]], "smooth");
        fkeys(sh2, [[0, 0], [0.18, 54], [0.95, 60], [D, 26]]);
        var sh3 = addPic(c, "ov_shard_1", 1610, 810, 38, "PARALLAX / rose shard 2");
        keys(P(sh3), [[0, [1560, 790]], [D, [1696, 872]]], "smooth");
        keys(R(sh3), [[0, 25], [D, -12]], "smooth");
        fkeys(sh3, [[0, 0], [0.22, 64], [D, 38]]);
        var sh4 = addPic(c, "ov_shard_0", 360, 512, 24, "PARALLAX / ice shard 2");
        keys(P(sh4), [[0, [384, 524]], [D, [288, 462]]], "smooth");
        keys(R(sh4), [[0, -22], [D, 18]], "smooth");
        fkeys(sh4, [[0, 0], [0.26, 54], [D, 32]]);

        overlay(c, "grad_bottom", 98, "GRADE / bottom shadow");
        overlay(c, "grad_left", 68, "GRADE / left shadow");
        overlay(c, "vignette", 80, "GRADE / vignette");

        var lab = art(c, "s5_label", 122, 616);
        reveal(lab, 0.12, 0.32, -16, 0, null);
        var main = art(c, "s5_main", 110, 648);
        reveal(main, 0.16, 0.44, 0, 28, 105);
        var zh = art(c, "s5_zh", 736, 860);
        reveal(zh, 0.44, 0.30, 0, 14, null);
        var en = art(c, "s5_en", 736, 944);
        reveal(en, 0.59, 0.30, 0, 10, null);

        // opening flash from primary impact
        var flash = addPic(c, "ov_spark", 960, 610, 220, "FX / impact flash");
        flash.blendingMode = BlendingMode.ADD;
        fkeys(flash, [[0, 92], [0.07, 64], [0.18, 22], [0.28, 0]]);
        addMarker(c, 0.0, "IMPACT / prism fan + ring + flash");
        addMarker(c, 0.16, "line 1 enters");
        addMarker(c, 0.44, "Chinese tagline in");
        addMarker(c, 0.59, "English tagline in");
        return c;
    }

    // =====================================================================
    // SHOT 06 / TITLE — quiet aftermath, poster lock-up, chroma + light sweep
    // =====================================================================
    function buildTitle() {
        var D = 2.0, c = newComp("07 · TITLE / HOSHIFURU", D);
        var bg = addPic(c, "bg_keyvisual", 960, 650, 130, "KEY VISUAL / title horizon");
        keys(S(bg), [[0, [130, 130]], [D, [139, 139]]], "smooth");
        keys(P(bg), [[0, [960, 650]], [D, [972, 664]]], "smooth");

        var gradL = overlay(c, "grad_left", 0, "GRADE / left shadow");
        keys(O(gradL), [[0, 0], [0.34, 64], [D, 64]], "linear");
        var gradC = overlay(c, "grad_cinema", 0, "GRADE / cinema matte");
        keys(O(gradC), [[0, 0], [0.3, 46], [D, 46]], "linear");
        var vig = overlay(c, "vignette", 0, "GRADE / vignette");
        keys(O(vig), [[0, 40], [0.34, 76], [D, 76]], "linear");

        // background twinkles
        var sp = addPic(c, "ov_spark", 891, 366, 138, "LIGHT / horizon star");
        sp.blendingMode = BlendingMode.ADD;
        fkeys(sp, [[0, 28], [0.22, 64], [0.55, 42], [0.9, 64], [1.35, 48], [D, 54]]);
        keys(R(sp), [[0, 0], [D, 18]], "linear");
        keys(S(sp), [[0, [116, 116]], [0.38, [140, 140]], [D, [156, 156]]], "smooth");
        var st = addPic(c, "ov_streak", 891, 366, 100, "LIGHT / title anamorphic streak");
        st.blendingMode = BlendingMode.ADD;
        keys(S(st), [[0, [16, 86]], [0.3, [125, 100]], [0.7, [140, 100]], [D, [152, 100]]], "smooth");
        fkeys(st, [[0, 0], [0.11, 70], [0.3, 44], [0.56, 58], [1.0, 40], [D, 46]]);
        var sp2 = addPic(c, "ov_spark_cyan", 1586, 154, 36, "LIGHT / distant cyan glint");
        sp2.blendingMode = BlendingMode.ADD;
        fkeys(sp2, [[0, 0], [0.44, 0], [0.66, 72], [0.83, 20], [1.04, 60], [D, 22]]);
        keys(R(sp2), [[0, 8], [D, 32]], "linear");
        var sh = addPic(c, "ov_shard_1", 1140, 244, 20, "PARALLAX / drifting rose glass");
        keys(P(sh), [[0, [1112, 190]], [D, [1180, 282]]], "smooth");
        keys(R(sh), [[0, -14], [D, 20]], "smooth");
        fkeys(sh, [[0, 0], [0.3, 0], [0.52, 54], [1.2, 40], [D, 26]]);

        // ---- title lock-up ----
        var main = art(c, "title_main", 97, 158, 82);
        var baseP = P(main).value; // centre of the title
        var cx = baseP[0], cy = baseP[1];
        var gCyan = addPic(c, "title_cyan", cx - 7, cy, 82, "TITLE / cyan chroma echo");
        var gMag = addPic(c, "title_magenta", cx + 7, cy, 82, "TITLE / magenta chroma echo");
        var trio = [gCyan, gMag, main];
        for (var i = 0; i < trio.length; i++) {
            keys(S(trio[i]), [[0.06, [94, 94]], [0.34, [83.7, 83.7]], [0.56, [82, 82]], [D, [83, 83]]], "smooth");
        }
        keys(P(gCyan), [[0.06, [cx - 38, cy + 30]], [0.28, [cx - 12, cy + 4]], [0.5, [cx - 7, cy]], [D, [cx - 7, cy]]], "smooth");
        keys(P(gMag), [[0.06, [cx + 38, cy + 30]], [0.28, [cx + 12, cy + 4]], [0.5, [cx + 7, cy]], [D, [cx + 7, cy]]], "smooth");
        keys(P(main), [[0.05, [cx, cy + 30]], [0.28, [cx, cy + 3]], [0.52, [cx, cy]], [D, [cx, cy]]], "smooth");
        fkeys(gCyan, [[0.06, 0], [0.20, 82], [0.5, 56], [1.15, 46], [D, 40]]);
        fkeys(gMag, [[0.06, 0], [0.20, 82], [0.5, 58], [1.15, 48], [D, 42]]);
        fkeys(main, [[0.02, 0], [0.24, 100], [D, 100]]);

        // moving highlight band: masked duplicate of the title, ADD blend
        try {
            var sweep = addPic(c, "title_main", cx, cy, 82, "TITLE / light-sweep duplicate");
            sweep.blendingMode = BlendingMode.ADD;
            fkeys(sweep, [[0.54, 0], [0.62, 92], [0.92, 72], [1.04, 0]]);
            addSweepMask(sweep, 0.56, 1.03, 180, 130, 32, 8);
        } catch (eSweep) { log("WARN sweep skipped: " + eSweep.toString()); }

        var kick = art(c, "title_kicker", 124, 118);
        reveal(kick, 0.14, 0.32, -18, -4, null);
        var en = art(c, "title_en", 126, 492, 95);
        reveal(en, 0.42, 0.32, 0, 20, null);
        var zh = art(c, "title_zh", 130, 590);
        reveal(zh, 0.56, 0.32, 0, 17, null);
        var credit = art(c, "title_credit", 130, 1014);
        reveal(credit, 0.82, 0.30, 0, 8, null);
        var mark = art(c, "end_mark", 1460, 1018);
        keys(O(mark), [[0.96, 0], [1.24, 68], [D, 68]], "linear");
        keys(P(mark), [[0.96, [P(mark).value[0], P(mark).value[1] + 7]], [1.24, [P(mark).value[0], P(mark).value[1]]]], "smooth");

        addMarker(c, 0.0, "AFTERMATH / art breathing");
        addMarker(c, 0.08, "title rises + chroma settles");
        addMarker(c, 0.42, "English title in");
        addMarker(c, 0.56, "light sweep across title");
        addMarker(c, 0.82, "credit line in");
        return c;
    }

    // =====================================================================
    // MASTER
    // =====================================================================
    function buildMaster(shots) {
        var D = 10.0;
        var m = newComp("01 · HOSHIFURU_MASTER", D);
        m.comment = "HOSHIFURU / Before the Star Falls — 10s concept trailer. 6 shots, 300 frames, 30 fps, 1920x1080.";
        var starts = [0.0, 1.6, 3.2, 4.8, 6.4, 8.0];
        var labels = ["01 MIDNIGHT", "02 THE CALL", "03 THE PROMISE", "04 RUN", "05 STARFALL", "06 TITLE"];
        for (var i = 0; i < shots.length; i++) {
            var l = m.layers.add(shots[i]);
            l.name = labels[i] + " / prerender";
            l.startTime = starts[i];
            l.inPoint = starts[i];
            l.outPoint = starts[i] + shots[i].duration;
            addMarker(m, starts[i], labels[i]);
        }
        // original procedural score (see tools/make_score.py) — 150 BPM, synced to the six cuts
        var aud = m.layers.add(assets["score"]);
        aud.name = "AUDIO / HOSHIFURU — original score";
        aud.startTime = 0;
        aud.inPoint = 0;
        aud.outPoint = D;
        aud.audioEnabled = true;
        try { aud.property("ADBE Audio Group").property("ADBE Audio Levels").setValue([0, 0]); } catch (eAud) {}
        addMarker(m, 8.0, "AUDIO / final title impact + dawn cadence");
        // fade up from black on the master (added last => topmost; opaque plate, animated alpha)
        var black = addPic(m, "ov_black", W / 2, H / 2, 100, "MASTER / fade from black");
        black.outPoint = 0.28;
        keys(O(black), [[0, 100], [0.12, 60], [0.28, 0]], "smooth");
        try { black.locked = true; } catch (e) {}
        return m;
    }

    // =====================================================================
    try {
        app.beginUndoGroup("Build HOSHIFURU");
        app.newProject();
        project = app.project;
        project.bitsPerChannel = 8;
        compFolder = project.items.addFolder("02_COMPS");
        mediaFolder = project.items.addFolder("01_MEDIA");
        log("project ready");
        importOne(new File(ROOT + "/assets/gen/01_keyvisual.png"), "bg_keyvisual", mediaFolder);
        importOne(new File(ROOT + "/assets/gen/02_awakening.png"), "bg_awakening", mediaFolder);
        importOne(new File(ROOT + "/assets/gen/03_leap.png"), "bg_leap", mediaFolder);
        importOne(new File(ROOT + "/assets/gen/04_starfall.png"), "bg_starfall", mediaFolder);
        var ng = importDir("/assets/graphics", "");
        var no = importDir("/assets/overlays", "ov_");
        importOne(new File(ROOT + "/assets/audio/hoshifuru_score_10s.wav"), "score", mediaFolder);
        log("imported: 4 backgrounds, " + ng + " graphics, " + no + " overlays, 1 original score");

        var shots = [];
        shots.push(buildShot01()); log("shot 01 OK");
        shots.push(buildShot02()); log("shot 02 OK");
        shots.push(buildShot03()); log("shot 03 OK");
        shots.push(buildShot04()); log("shot 04 OK");
        shots.push(buildShot05()); log("shot 05 OK");
        shots.push(buildTitle()); log("shot 06 OK");
        var master = buildMaster(shots); log("master OK");
        master.workAreaStart = 0;
        master.workAreaDuration = 10;

        // add a render-queue item so aerender can use this project directly
        try {
            var rq = project.renderQueue.items.add(master);
            log("render queue added");
            try { log("RENDER_TEMPLATES=" + rq.templates.join(" || ")); } catch (e1) { log("WARN rq templates " + e1.toString()); }
            var om = rq.outputModule(1);
            try { log("OUTPUT_TEMPLATES=" + om.templates.join(" || ")); } catch (e2) { log("WARN om templates " + e2.toString()); }
        } catch (eRq) { log("WARN render queue: " + eRq.toString()); }

        try { app.endUndoGroup(); } catch (eU) {}
        var out = new File(ROOT + "/ae/HOSHIFURU.aep");
        project.save(out);
        log("SAVED " + out.fsName + " items=" + project.numItems);
        log("BUILD OK");
    } catch (err) {
        log("BUILD FATAL " + err.toString() + " line " + err.line + " file=" + err.fileName);
        try { app.endUndoGroup(); } catch (eU2) {}
    }
    // let AE flush the log and write the AEP before exiting
    try { app.quit(); } catch (eQ) {}
})();
