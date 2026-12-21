'use strict';
// Wire contract for the managed extension. Each operation still owns its
// reservation, response validation and timeout policy.
const path = require('node:path');
const { isInternalCommand, privateReply } = require('./ohmybuddy-compat');
const extensionPath = path.join(__dirname, 'pi-web-session-extension.ts');

const sideSpeedName = 'ohmybuddy-side-speed';
function findCommand(data, capability, { side = false } = {}) {
    if (side && capability !== 'speed-v1') return undefined;
    const source = side ? `<inline:${sideSpeedName}>` : extensionPath;
    return data.commands?.find(command => command.source === 'extension'
        && (command.sourceInfo?.path || command.path) === source
        && isInternalCommand(command.name)
        && (capability === undefined || command.description?.includes(capability)));
}

function publicCommands(data) {
    return { ...data, commands: data.commands.filter(command => !isInternalCommand(command.name)) };
}

// Classify by the presence of a reserved field before checking its value.
// Late, unknown and malformed replies must never become public notifications.
const markers = [
    'pivaneModels', 'pivaneMcp', 'pivaneSpeedReply', 'pivaneSpeedState',
    'pivaneThreadResult', 'pivaneAgentProfileLoaded', 'pivaneAssistantProjectLoaded',
    'pivaneBot', 'pivaneCron', 'pivaneProgress', 'pivaneBackgroundWork',
    'pivaneSubagents', 'pivaneResources', 'pivaneTitleEligibility', 'pivaneTitle',
    'pivaneHistory', 'pivaneContext', 'pivaneNavigation'
];
function readNotice(event) {
    if (event.type !== 'extension_ui_request' || event.method !== 'notify' || typeof event.message !== 'string') return null;
    let result;
    try { result = privateReply(JSON.parse(event.message)); } catch { return null; }
    if (!result || typeof result !== 'object' || Array.isArray(result)) return null;
    return markers.some(key => Object.hasOwn(result, key)) ? result : null;
}

module.exports = { extensionPath, sideSpeedName, findCommand, publicCommands, readNotice };
