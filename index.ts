/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { EquicordDevs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    platform: {
        type: OptionType.SELECT,
        description: "What platform to pretend you're on.",
        restartNeeded: true,
        options: [
            { label: "Android", value: "android", default: true },
            { label: "iOS", value: "ios" },
            { label: "Desktop", value: "desktop" },
            { label: "Web", value: "web" },
            { label: "Xbox", value: "xbox" },
            { label: "PlayStation", value: "playstation" },
            { label: "VR", value: "vr" }
        ]
    },
    deviceVendorId: {
        type: OptionType.STRING,
        description: "Stable device vendor ID sent on mobile/VR profiles. Generated automatically; do not edit.",
        default: "",
        hidden: true
    }
});

type PlatformProperties = Record<string, string | boolean>;

// Each profile is spread over the client's real IDENTIFY properties, so only the
// fields needed to make the claimed platform internally consistent are listed.
// client_build_number, capabilities, client_launch_id, client_state and
// native_build_number are intentionally never overridden so the desktop client
// keeps receiving a READY payload it can consume.
const PLATFORMS: Record<string, PlatformProperties> = {
    android: {
        os: "Android",
        browser: "Discord Android",
        device: "Pixel 8 Pro",
        system_locale: "en-US",
        client_version: "262.5 - rn",
        release_channel: "googleRelease",
        os_version: "14",
        os_sdk_version: "34",
        browser_user_agent: "Discord-Android/262205;RNA"
    },
    ios: {
        os: "iOS",
        browser: "Discord iOS",
        device: "iPhone 15 Pro Max",
        system_locale: "en-US",
        client_version: "262.5",
        release_channel: "AppStore",
        os_version: "18.2",
        browser_user_agent: "Discord-iOS/262205"
    },
    // The real client is already desktop: nothing to override.
    desktop: {},
    web: {
        os: "Windows",
        browser: "Chrome",
        device: "",
        system_locale: "en-US",
        browser_user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        browser_version: "131.0.0.0",
        os_version: "10",
        referrer: "",
        referring_domain: "",
        referrer_current: "",
        referring_domain_current: "",
        release_channel: "stable"
    },
    xbox: {
        os: "Xbox",
        browser: "Discord Embedded",
        device: "Xbox Series X",
        system_locale: "en-US",
        client_version: "3.2.4",
        release_channel: "store",
        os_version: "10.0.22000",
        browser_user_agent: "Discord/Xbox"
    },
    playstation: {
        os: "PlayStation",
        browser: "Discord Embedded",
        device: "PlayStation 5",
        system_locale: "en-US",
        client_version: "3.2.4",
        release_channel: "store",
        os_version: "11.0",
        browser_user_agent: "Discord/PlayStation"
    },
    vr: {
        os: "Android",
        browser: "Discord VR",
        device: "Quest",
        system_locale: "en-US",
        has_client_mods: false,
        client_version: "278.14 - rn",
        release_channel: "googleRelease",
        os_version: "14",
        os_sdk_version: "34",
        browser_user_agent: "Discord-Android/278014;RNA"
    }
};

// Platforms whose real clients send a device_vendor_id.
const VENDOR_ID_PLATFORMS = new Set(["android", "ios", "vr"]);

function getDeviceVendorId(): string {
    if (!settings.store.deviceVendorId) {
        // Assigning to the settings store persists the value automatically,
        // so it stays the same across restarts.
        settings.store.deviceVendorId = crypto.randomUUID();
    }
    return settings.store.deviceVendorId;
}

export default definePlugin({
    name: "PlatformSpoofer",
    description: "Spoof what platform or device you're on with full, consistent platform profiles",
    authors: [EquicordDevs.Drag, EquicordDevs.neoarz, { name: "Mime", id: 957164619061932045n }],
    settings,
    patches: [
        {
            find: "_doIdentify(){",
            group: true,
            replacement: [
                {
                    match: /window\._ws=null,null!=(\i)/,
                    replace: "window._ws=null,($1?.ws.close(1000),false)"
                },
                {
                    match: /(?<=properties:)\i(?=,)/,
                    replace: "{...$&,...$self.getProperties()}"
                }
            ]
        }
    ],
    getProperties() {
        const { platform } = settings.store;
        const properties: PlatformProperties = { ...(PLATFORMS[platform] ?? {}) };

        if (VENDOR_ID_PLATFORMS.has(platform))
            properties.device_vendor_id = getDeviceVendorId();

        return properties;
    }
});
