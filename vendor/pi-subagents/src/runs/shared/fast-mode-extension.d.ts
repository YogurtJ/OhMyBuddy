import type { BeforeProviderRequestEvent, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { FastServiceTier } from "../../shared/types.ts";
export declare function rewriteFastModeProviderRequest(event: BeforeProviderRequestEvent, serviceTier: FastServiceTier): unknown;
export default function registerSubagentFastModeExtension(pi: ExtensionAPI): void;
