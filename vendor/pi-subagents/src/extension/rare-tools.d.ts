import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { DisabledFeatureSurface } from "../shared/disabled-features.ts";
import { type Front, type FrontDeps } from "./typed-tools.ts";
/** The rare tools this session's config keeps. */
export declare function rareFronts(disabled: DisabledFeatureSurface | undefined): Front[];
/**
 * Registers the rare tools and turns on tool_search, which finds them, in every session that has any.
 * Without Pi's tool_search (Pi started with --no-extensions, or settings removing the built-in) nothing
 * could load them, so the session declares them all from the start instead.
 */
export declare function registerRareTools(pi: ExtensionAPI, deps: FrontDeps, disabled: DisabledFeatureSurface | undefined): void;
