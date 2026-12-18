
(function () {
    "use strict";

    const manifest = {"asset-packs/incoming/make-lies-great-again/effects/giant_wall.png": {"sha256": "d34406adb479f4f172a0b7d2d397fe0be5d533cbb2c087812fc74aa5706d951c", "normal": "generated-living-light/d95cabe7d6e2302b/normal.png", "cavity": "generated-living-light/d95cabe7d6e2302b/cavity.png", "height": "generated-living-light/d95cabe7d6e2302b/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/manhattan/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/a8d6fd0fecd897c5/normal.png", "cavity": "generated-living-light/a8d6fd0fecd897c5/cavity.png", "height": "generated-living-light/a8d6fd0fecd897c5/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/manhattan/ground_fill.png": {"sha256": "9bbf45e96f025a8add6a1ae008deb18d0b780cb1e7040dd4de945aaae5b7b424", "normal": "generated-living-light/767c9d234636d926/normal.png", "cavity": "generated-living-light/767c9d234636d926/cavity.png", "height": "generated-living-light/767c9d234636d926/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/manhattan/ground_top.png": {"sha256": "31f0304c2b80f3e4606427ae8a29550f0858b8c33902e8e86497f0b39cc80a51", "normal": "generated-living-light/590ed0d0099e5fe6/normal.png", "cavity": "generated-living-light/590ed0d0099e5fe6/cavity.png", "height": "generated-living-light/590ed0d0099e5fe6/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/manhattan/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/7f0f4120e560247a/normal.png", "cavity": "generated-living-light/7f0f4120e560247a/cavity.png", "height": "generated-living-light/7f0f4120e560247a/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/manhattan/wall.png": {"sha256": "797ed165c47d41aad8fea537ad1d98a1c52a12a1a733dd506616db9d54909e2f", "normal": "generated-living-light/a9611f0af258dfb8/normal.png", "cavity": "generated-living-light/a9611f0af258dfb8/cavity.png", "height": "generated-living-light/a9611f0af258dfb8/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/moon_resort/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/df4e3eee4fc35e94/normal.png", "cavity": "generated-living-light/df4e3eee4fc35e94/cavity.png", "height": "generated-living-light/df4e3eee4fc35e94/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/moon_resort/ground_fill.png": {"sha256": "7ca49dc6c515fd7d870991d994ae6f875f6c0217d56a85cc478a5dcb38b1260c", "normal": "generated-living-light/682da50f77bec838/normal.png", "cavity": "generated-living-light/682da50f77bec838/cavity.png", "height": "generated-living-light/682da50f77bec838/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/moon_resort/ground_top.png": {"sha256": "9ddbc59bce687b48e8a0e7d2e8ef66d5512cd0ea815bf094d6e388842c96f5f7", "normal": "generated-living-light/8d730307f1a14af9/normal.png", "cavity": "generated-living-light/8d730307f1a14af9/cavity.png", "height": "generated-living-light/8d730307f1a14af9/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/moon_resort/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/3c38c431eda6f751/normal.png", "cavity": "generated-living-light/3c38c431eda6f751/cavity.png", "height": "generated-living-light/3c38c431eda6f751/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/moon_resort/wall.png": {"sha256": "580156de6f7faeb10448e4ac7dca6631ced9e8ac78463e46a177dd24d6a6ea1a", "normal": "generated-living-light/536b10f9bd6fe50c/normal.png", "cavity": "generated-living-light/536b10f9bd6fe50c/cavity.png", "height": "generated-living-light/536b10f9bd6fe50c/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/rally/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/7d3d8f6fa74ef1c4/normal.png", "cavity": "generated-living-light/7d3d8f6fa74ef1c4/cavity.png", "height": "generated-living-light/7d3d8f6fa74ef1c4/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/rally/ground_fill.png": {"sha256": "a1475fe7baf43646b710598316716bf02e77aceef004ce1d5f52e53062327567", "normal": "generated-living-light/b90184649d28e1fe/normal.png", "cavity": "generated-living-light/b90184649d28e1fe/cavity.png", "height": "generated-living-light/b90184649d28e1fe/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/rally/ground_top.png": {"sha256": "95002cb9bf1152dc2c14d782f481bdb82a1eb8549a280443f6504472e144b0a2", "normal": "generated-living-light/64a170409a754027/normal.png", "cavity": "generated-living-light/64a170409a754027/cavity.png", "height": "generated-living-light/64a170409a754027/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/rally/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/2e55abfb24976d77/normal.png", "cavity": "generated-living-light/2e55abfb24976d77/cavity.png", "height": "generated-living-light/2e55abfb24976d77/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/rally/wall.png": {"sha256": "4d0bef5fb282cf986f02af137630f3cef4bc805acca1830153abc067de93ab6d", "normal": "generated-living-light/27fc769887867abd/normal.png", "cavity": "generated-living-light/27fc769887867abd/cavity.png", "height": "generated-living-light/27fc769887867abd/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/reptile_hq/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/9bc7c5f70d65588c/normal.png", "cavity": "generated-living-light/9bc7c5f70d65588c/cavity.png", "height": "generated-living-light/9bc7c5f70d65588c/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/reptile_hq/ground_fill.png": {"sha256": "9def659bec3e853565ce753d8af4e6126f79bbb91f66e3e391c96d38dc8a24ac", "normal": "generated-living-light/bc95bfbb50f2279c/normal.png", "cavity": "generated-living-light/bc95bfbb50f2279c/cavity.png", "height": "generated-living-light/bc95bfbb50f2279c/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/reptile_hq/ground_top.png": {"sha256": "e6317dbd2d9cff8891cb440907582eff6768b0e1c356539cc9ee3c17af4ddb46", "normal": "generated-living-light/2005f3ba8fd8f5d5/normal.png", "cavity": "generated-living-light/2005f3ba8fd8f5d5/cavity.png", "height": "generated-living-light/2005f3ba8fd8f5d5/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/reptile_hq/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/68ce73934dece1bf/normal.png", "cavity": "generated-living-light/68ce73934dece1bf/cavity.png", "height": "generated-living-light/68ce73934dece1bf/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/reptile_hq/wall.png": {"sha256": "585a63e0e3f4e2803ac07f9a332c2cef4a99924b26ec2865aaf52eecc5e29f7c", "normal": "generated-living-light/05cf73aa8320206b/normal.png", "cavity": "generated-living-light/05cf73aa8320206b/cavity.png", "height": "generated-living-light/05cf73aa8320206b/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/studio/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/d06c122bcf4ee53d/normal.png", "cavity": "generated-living-light/d06c122bcf4ee53d/cavity.png", "height": "generated-living-light/d06c122bcf4ee53d/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/studio/ground_fill.png": {"sha256": "5d0733f3bc9cd803aa7f4851a577ab4705c8cf16bd0da368b4df713c27b9e786", "normal": "generated-living-light/f64f709c66dc6a41/normal.png", "cavity": "generated-living-light/f64f709c66dc6a41/cavity.png", "height": "generated-living-light/f64f709c66dc6a41/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/studio/ground_top.png": {"sha256": "70897e0053584fc65bbde202e6d7044b5d4dc7e96273d15bce2a8dca190c08a3", "normal": "generated-living-light/1b5d26eb41cef8ca/normal.png", "cavity": "generated-living-light/1b5d26eb41cef8ca/cavity.png", "height": "generated-living-light/1b5d26eb41cef8ca/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/studio/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/200177d8c97e0e78/normal.png", "cavity": "generated-living-light/200177d8c97e0e78/cavity.png", "height": "generated-living-light/200177d8c97e0e78/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/studio/wall.png": {"sha256": "b3e4417fb201dcbacaeeb354eed8b851cb51f2ff1f82700a4fac559d851b364e", "normal": "generated-living-light/3f680571eefb9559/normal.png", "cavity": "generated-living-light/3f680571eefb9559/cavity.png", "height": "generated-living-light/3f680571eefb9559/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/truth_machine/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/35681e3acfcb65d7/normal.png", "cavity": "generated-living-light/35681e3acfcb65d7/cavity.png", "height": "generated-living-light/35681e3acfcb65d7/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/truth_machine/ground_fill.png": {"sha256": "e2f494671d525c9e2e498ef790b225781e13666708ecb905e0290562cc96f0f8", "normal": "generated-living-light/1fb841ad5510020e/normal.png", "cavity": "generated-living-light/1fb841ad5510020e/cavity.png", "height": "generated-living-light/1fb841ad5510020e/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/truth_machine/ground_top.png": {"sha256": "385a746552d46cb9e9c454ce71a19028517342dffcd0a7e9f4601159099fd394", "normal": "generated-living-light/c2eb706ac6748369/normal.png", "cavity": "generated-living-light/c2eb706ac6748369/cavity.png", "height": "generated-living-light/c2eb706ac6748369/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/truth_machine/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/2877a1456dcf3156/normal.png", "cavity": "generated-living-light/2877a1456dcf3156/cavity.png", "height": "generated-living-light/2877a1456dcf3156/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/truth_machine/wall.png": {"sha256": "59b957a8a28c651e68d6565d747be9ef1bb9c29155e34964353bd75351a4a604", "normal": "generated-living-light/44a28eb9224782d1/normal.png", "cavity": "generated-living-light/44a28eb9224782d1/cavity.png", "height": "generated-living-light/44a28eb9224782d1/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/white_house/concrete.png": {"sha256": "8cc7f0c6b575c1159fb1d8aebc70705aeb98e0e1ca58d846429521666899bb09", "normal": "generated-living-light/f1f01efcd08d9f72/normal.png", "cavity": "generated-living-light/f1f01efcd08d9f72/cavity.png", "height": "generated-living-light/f1f01efcd08d9f72/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/white_house/ground_fill.png": {"sha256": "cc66ea56c5e4cba2d297696b3bf0b3d20d2c9ab376afdbc458a9327a2aa4dbb6", "normal": "generated-living-light/5eb741f9c98eaf7b/normal.png", "cavity": "generated-living-light/5eb741f9c98eaf7b/cavity.png", "height": "generated-living-light/5eb741f9c98eaf7b/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/white_house/ground_top.png": {"sha256": "db27383b47c34e1e705934d8148731e86d53bcb195af3cce1d171cd7eff851ff", "normal": "generated-living-light/6023c9da594a7488/normal.png", "cavity": "generated-living-light/6023c9da594a7488/cavity.png", "height": "generated-living-light/6023c9da594a7488/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/white_house/metal.png": {"sha256": "99425cd96cbbe5a7fc7a6eecc9cf28e20abe91bc878c7bef4c330e4ff4cc44ec", "normal": "generated-living-light/d55ad1caa160e8a6/normal.png", "cavity": "generated-living-light/d55ad1caa160e8a6/cavity.png", "height": "generated-living-light/d55ad1caa160e8a6/height.png"}, "asset-packs/incoming/make-lies-great-again/tiles/white_house/wall.png": {"sha256": "5e9abf0a281a57c96f9cffaffd70901f977d5fc1feabc46f8cdf688dab56f6d1", "normal": "generated-living-light/5e4f58635ac39987/normal.png", "cavity": "generated-living-light/5e4f58635ac39987/cavity.png", "height": "generated-living-light/5e4f58635ac39987/height.png"}, "reference/skins/rusty-robot.png": {"sha256": "143d913ba86d16bc4a576033da5bb4240a68150d0a63d18b5ac9e50fedc43df5", "normal": "generated-living-light/be3068e4c84c6fcc/normal.png", "cavity": "generated-living-light/be3068e4c84c6fcc/cavity.png", "height": "generated-living-light/be3068e4c84c6fcc/height.png"}, "shared/components/pod-i-nad/textures/tiles/bark.png": {"sha256": "29177aba0d6b09a946c3cdda32d801996979862c89c8294fbbf99fc395389e0f", "normal": "generated-living-light/15087f9eee320784/normal.png", "cavity": "generated-living-light/15087f9eee320784/cavity.png", "height": "generated-living-light/15087f9eee320784/height.png"}, "shared/components/pod-i-nad/textures/tiles/brick.png": {"sha256": "0b80056803cb2795a58079675ca18c77c3d4860f30b6597ac68bafcdb91a25fd", "normal": "generated-living-light/c4b464bf5d38dcf5/normal.png", "cavity": "generated-living-light/c4b464bf5d38dcf5/cavity.png", "height": "generated-living-light/c4b464bf5d38dcf5/height.png"}, "shared/components/pod-i-nad/textures/tiles/frost_brick.png": {"sha256": "4f9dff61accac8173fc0b0829ad14db9fcd3324c716e11307e9821fa24b8fe1f", "normal": "generated-living-light/a68de7e9c421c9e3/normal.png", "cavity": "generated-living-light/a68de7e9c421c9e3/cavity.png", "height": "generated-living-light/a68de7e9c421c9e3/height.png"}, "shared/components/pod-i-nad/textures/tiles/sand.png": {"sha256": "e150a8d4b1d0b9ff87194820d1685687796845a2591a706f11be801d66489809", "normal": "generated-living-light/77aa61b62e1b9ecc/normal.png", "cavity": "generated-living-light/77aa61b62e1b9ecc/cavity.png", "height": "generated-living-light/77aa61b62e1b9ecc/height.png"}, "shared/components/pod-i-nad/textures/tiles/stone.png": {"sha256": "615b530f384c6fe5d0497e19afffa34bff2e4a023830664cb06021abb863d294", "normal": "generated-living-light/a609ff817e182034/normal.png", "cavity": "generated-living-light/a609ff817e182034/cavity.png", "height": "generated-living-light/a609ff817e182034/height.png"}, "shared/components/pod-i-nad/textures/tiles/wood.png": {"sha256": "bd0d0c6d7e81da50b749ec571623cc60d041ceda903202c49bb5fa114a32d352", "normal": "generated-living-light/b20c158a6a1b933b/normal.png", "cavity": "generated-living-light/b20c158a6a1b933b/cavity.png", "height": "generated-living-light/b20c158a6a1b933b/height.png"}, "symphonia/game/a/ext/stone.jpg": {"sha256": "4d26a4954f9b026c935c0921fc12557b932fbe7001da9e13b08adda123b67b7d", "normal": "generated-living-light/7d482ddf634ed784/normal.png", "cavity": "generated-living-light/7d482ddf634ed784/cavity.png", "height": "generated-living-light/7d482ddf634ed784/height.png"}, "symphonia/game/a/ext/wood.png": {"sha256": "168f1b65ce2381abdcabd46ad415d0bb198a2a278ea42c6e25c322fda82d3c12", "normal": "generated-living-light/4775e61030d490bf/normal.png", "cavity": "generated-living-light/4775e61030d490bf/cavity.png", "height": "generated-living-light/4775e61030d490bf/height.png"}, "symphonia/game/a/mz/rock1.webp": {"sha256": "9bfd9a5556bc6049c8313a8883d898d9bf8a8ce2b4a9f52bce54e7a7842c8f9a", "normal": "generated-living-light/6fe0b76ccc3cf00f/normal.png", "cavity": "generated-living-light/6fe0b76ccc3cf00f/cavity.png", "height": "generated-living-light/6fe0b76ccc3cf00f/height.png"}};
    const cache = new Map();
    const pending = new WeakSet();
    const applied = new WeakSet();
    const processedScenes = new WeakMap();

    const base = new URL(
        "./",
        document.currentScript.src
    );

    const repoRoot = new URL("../", base);

    const manifestURLs = new Map(
        Object.entries(manifest).map(([name, data]) => [
            new URL(name, repoRoot).pathname,
            data
        ])
    );

    function findMaterial(texture) {
        const image = texture && texture.image;
        const src = image && (image.currentSrc || image.src);

        if (!src) return null;

        try {
            return manifestURLs.get(
                new URL(src, document.baseURI).pathname
            ) || null;
        } catch {
            return null;
        }
    }

    function loadNormal(T, data, original) {
        const url = new URL(data.normal, repoRoot).href;

        if (!cache.has(url)) {
            const loader = new T.TextureLoader();
            cache.set(url, new Promise((resolve, reject) => {
                loader.load(url, resolve, undefined, reject);
            }));
        }

        return cache.get(url).then(source => {
            const tex = source.clone();

            tex.wrapS = original.wrapS;
            tex.wrapT = original.wrapT;
            tex.repeat.copy(original.repeat);
            tex.offset.copy(original.offset);
            tex.center.copy(original.center);
            tex.rotation = original.rotation;
            tex.flipY = original.flipY;
            tex.anisotropy = original.anisotropy;

            if ("channel" in original) {
                tex.channel = original.channel;
            }

            if (T.NoColorSpace !== undefined) {
                tex.colorSpace = T.NoColorSpace;
            }

            tex.needsUpdate = true;
            return tex;
        });
    }

    function improveMaterial(T, material) {
        if (!material || pending.has(material)
            || applied.has(material)) return;

        if (!material.isMeshStandardMaterial
            && !material.isMeshPhongMaterial) return;

        if (!material.map || material.normalMap
            || material.bumpMap || material.transparent) return;

        const data = findMaterial(material.map);
        if (!data) return;

        const original = material.map;
        pending.add(material);

        loadNormal(T, data, original).then(normal => {
            pending.delete(material);

            if (material.map !== original
                || material.normalMap || material.bumpMap) {
                normal.dispose();
                return;
            }

            material.normalMap = normal;

            if (material.normalScale) {
                material.normalScale.set(0.35, 0.35);
            }

            material.needsUpdate = true;
            applied.add(material);

        }).catch(() => {
            pending.delete(material);
            applied.add(material);
        });
    }

    function improveScene(T, scene) {
        if (!scene || !scene.traverse) return;

        const now = performance.now();
        const last = processedScenes.get(scene) || -Infinity;

        if (now - last < 2000) return;
        processedScenes.set(scene, now);

        scene.traverse(object => {
            if (!object.isMesh || !object.material) return;

            const list = Array.isArray(object.material)
                ? object.material : [object.material];

            list.forEach(m => improveMaterial(T, m));
        });
    }

    window.META_LIVING_LIGHT = {
        apply: improveScene
    };

    function install() {
        const T = window.THREE;

        if (!T || !T.WebGLRenderer) return false;

        const proto = T.WebGLRenderer.prototype;

        if (proto.__metaLivingLight) return true;

        // Некоторые версии Three.js определяют render
        // непосредственно на экземпляре, а не в prototype.
        if (typeof proto.render !== "function") return false;

        const original = proto.render;

        proto.render = function(scene, camera) {
            try {
                improveScene(T, scene);
            } catch (_) {}

            return original.apply(this, arguments);
        };

        proto.__metaLivingLight = true;
        return true;
    }

    if (!install()) {
        let attempts = 0;

        const timer = setInterval(() => {
            if (install() || ++attempts >= 40) {
                clearInterval(timer);
            }
        }, 500);
    }

})();
