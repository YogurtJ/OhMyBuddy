// Initialize Pi's native validator before SDK resource discovery.
import { loadTheme, loadThemeSchema } from './pi-host-internals.mjs';

let initialization;
async function installNativeValidator() {
    const [theme, schema] = await Promise.all([loadTheme(), loadThemeSchema()]);
    theme.setThemeJsonValidator(schema.validateThemeJson);
}

// Await before managedLoaderOptions/createAgentSessionServices can discover themes.
export function initializeNativeThemeValidation() {
    return initialization ||= installNativeValidator();
}
