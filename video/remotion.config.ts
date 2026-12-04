import { Config } from "@remotion/cli/config";

// The book scene is WebGL; ANGLE gives the headless browser a real GPU context.
Config.setChromiumOpenGlRenderer("angle");
