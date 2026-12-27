import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
/** The parent does not transfer subagentOnlyExtensions to a placed child, so the machine must already load each one as a configured package. */
export declare function assertMachineLoadsSubagentOnlyExtensions(agentName: string, sources: readonly string[], configured: () => Set<string>): void;
export declare function resolveRemoteHerdrResources(cwd: string, resources: {
    agent: string;
    skills?: string[];
    toolCeiling?: string[];
    reads?: string[] | false;
}, remoteDefaultTools?: string[], projectTrusted?: boolean): {
    agent: string;
    skills: string[];
    tools: string[];
    systemPrompt: string;
    inheritProjectContext: boolean;
    inheritGlobalContext: boolean;
    inheritSkills: boolean;
};
export default function registerHerdrPiBridge(pi: ExtensionAPI): void;
