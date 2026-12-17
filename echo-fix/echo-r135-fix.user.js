// ==UserScript==
// @name         Echo Mod R135 Compatibility Fix [服装拓展 / 动作拓展]
// @namespace    https://www.bondage-asia.com/
// @version      1.0.7
// @description  Fix immediato a 0ms per Echo [服装拓展 / 动作拓展] su Bondage Club R135+ (wrapper su bcModSdk frozen + adattamento DrawCanvas -> destCanvas in DrawCharacter).
// @match        https://*.bondage-asia.com/club/*
// @match        https://*.bondageprojects.elementfx.com/*
// @match        https://bondageprojects.elementfx.com/*
// @match        https://*.bondage-europe.com/*
// @match        https://bondage-europe.com/*
// @match        https://*.bondageeurope.com/*
// @match        https://*.bondageprojects.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
    "use strict";

    const pageCode = `
    (function () {
        if (window.__echoR135FixInjected) return;
        window.__echoR135FixInjected = true;

        let imageGuardInstalled = false;

        function wrapMod(mod, modName) {
            if (!mod || typeof mod.patchFunction !== "function" || mod._echoR135Patched) {
                return mod;
            }
            const origPatch = mod.patchFunction.bind(mod);
            const wrappedMod = Object.assign({}, mod, {
                _echoR135Patched: true,
                patchFunction: function (fnName, patches) {
                    try {
                        if (fnName === "DrawCharacter" && patches && typeof patches === "object") {
                            const adapted = {};
                            for (const [k, v] of Object.entries(patches)) {
                                const newKey = k
                                    .replace(/\\bDrawCanvas\\b/g, "destCanvas")
                                    .replace(/\\bIsHeightResizeAllowed\\b/g, "respectHeightRatio");
                                const newVal = typeof v === "string"
                                    ? v.replace(/\\bDrawCanvas\\b/g, "destCanvas").replace(/\\bIsHeightResizeAllowed\\b/g, "respectHeightRatio")
                                    : v;
                                adapted[newKey] = newVal;
                            }
                            console.log("[EchoR135Fix] Adapted DrawCharacter R135 patch for " + (modName || "mod"));
                            return origPatch(fnName, adapted);
                        }
                        return origPatch(fnName, patches);
                    } catch (err) {
                        console.warn("[EchoR135Fix] Safely skipped incompatible patch on " + fnName + " for " + (modName || "mod") + ":", err && err.message ? err.message : err);
                    }
                }
            });
            console.log("[EchoR135Fix] ModSDK R135 wrapper installed for " + (modName || "unknown"));
            return wrappedMod;
        }

        function wrapBcModSdk(sdk) {
            if (!sdk || typeof sdk.registerMod !== "function" || sdk._echoR135Guarded) {
                return sdk;
            }
            const origRegisterMod = sdk.registerMod.bind(sdk);
            return Object.assign({}, sdk, {
                _echoR135Guarded: true,
                registerMod: function (info, ...rest) {
                    const mod = origRegisterMod(info, ...rest);
                    const modName = info && info.name ? String(info.name) : "";
                    return wrapMod(mod, modName);
                }
            });
        }

        try {
            let currentSdk = window.bcModSdk ? wrapBcModSdk(window.bcModSdk) : undefined;
            Object.defineProperty(window, "bcModSdk", {
                configurable: true,
                enumerable: true,
                get() {
                    return currentSdk;
                },
                set(val) {
                    currentSdk = wrapBcModSdk(val);
                }
            });
        } catch (_) {
            if (window.bcModSdk) wrapBcModSdk(window.bcModSdk);
        }

        function installImageSafetyGuards() {
            if (imageGuardInstalled) return false;
            let installedAny = false;

            if (typeof window.GLDrawLoadImage === "function" && !window.GLDrawLoadImage._echoR135Safe) {
                const origGL = window.GLDrawLoadImage;
                window.GLDrawLoadImage = function (gl, url, ...args) {
                    if (!url || typeof url !== "string" || url.includes("undefined") || url.includes("null")) {
                        return null;
                    }
                    return origGL.apply(this, [gl, url, ...args]);
                };
                window.GLDrawLoadImage._echoR135Safe = true;
                installedAny = true;
            }

            if (typeof window.DrawGetImage === "function" && !window.DrawGetImage._echoR135Safe) {
                const origGetImg = window.DrawGetImage;
                window.DrawGetImage = function (src, ...args) {
                    try {
                        const res = origGetImg.apply(this, [src, ...args]);
                        if (res && typeof res.addEventListener === "function" && !res._echoErrBound) {
                            res._echoErrBound = true;
                            res.addEventListener("error", () => {}, { once: true });
                        }
                        return res;
                    } catch (_) {
                        return origGetImg.apply(this, ["Assets/Female3DCG/Blank.png", ...args]);
                    }
                };
                window.DrawGetImage._echoR135Safe = true;
                installedAny = true;
            }

            if (installedAny) {
                imageGuardInstalled = true;
                console.log("[EchoR135Fix] Image & DrawGetImage R135 safety guards active.");
            }
            return installedAny;
        }

        const poll = setInterval(() => {
            installImageSafetyGuards();
            if (imageGuardInstalled) {
                clearInterval(poll);
            }
        }, 50);

        setTimeout(() => clearInterval(poll), 30000);
    })();
    `;

    const script = document.createElement("script");
    script.textContent = pageCode;
    (document.head || document.documentElement).prepend(script);
    script.remove();
})();
