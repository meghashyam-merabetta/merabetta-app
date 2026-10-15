import React from "react";
import { registerRootComponent } from "expo";
import App from "./App";
import { UpdateGate } from "./src/components/UpdateGate";
function Root() { return React.createElement(UpdateGate, { children: React.createElement(App) }); }
registerRootComponent(Root);
