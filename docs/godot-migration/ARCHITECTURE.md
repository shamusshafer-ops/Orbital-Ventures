# Proposed flight architecture

[Study overview](README.md) · [Milestones](ROADMAP.md) · [Compatibility](COMPATIBILITY.md)

## System boundaries

| System | Scope for the experiment | Long-term owner |
|---|---|---|
| Headquarters, cash, contracts, research, staffing, production and scheduling | Leave in HTML. Use a prepared test craft. | One campaign authority. HTML retains it through G6. |
| Hangar and part catalogue | Read the resolved design, attachment points, unlocked hardware and physical values. | HTML authors designs initially. A native builder comes after the flight decision. |
| Blender assets | Add GLB export for a few selected models beside the existing generated JavaScript kits. | One set of Blender sources and generation scripts. Both renderers can consume outputs. |
| Powered flight and guidance | Record JavaScript behavior, then translate only the path needed to fly each scenario. | Testable C# math outside Godot for supported native cases. Keep the browser implementation as the reference. |
| Contact and collisions | Compare existing foot contact with Jolt. Later try docking contact and detached debris. | Choose per interaction. Exactly one system advances each body at any instant. |
| Orbital motion and time warp | Keep analytical coast calculations and precise reference frames. Start with Earth orbit. | Flight math owns the trajectory. Local physics handles nearby contact when selected. |
| Terrain and distant worlds | One reproducible Moon patch, then Earth launch surroundings. | Add terrain streaming and other worlds only when the corresponding flight works. |
| Saves and recovery | Read-only captures first. Keep native settings and test files separate. | HTML controls campaign changes. A native save format needs its own migration decision. |

**What stays out of the first experiment.** A full solar system, a second management interface, a full asset conversion, a complete rocket editor, simultaneous active physics for distant ships, multiplayer and an overhaul of gravity. A native port alone supplies none of the missing aerodynamic, propulsion or guidance rules.

## Simulation and rendering

**One physical state at a time.** Keep time, position and velocity in double-precision C# values with explicit reference bodies and coordinate frames. Convert to a nearby origin for Godot rendering and Jolt. During contact, one chosen solver owns the body. Enter and leave that solver with position, velocity, rotation, angular velocity, mass and time intact. Apply gravity once. Recalculate the local surface velocity on a rotating body. Prevent high time warp from skipping contact or burns.

**One source of craft data.** Preserve the Blender Python generators and existing browser kits. Add a second exporter for selected GLBs and a matching data file containing stable IDs, local axes, pivots, sockets, nozzle and foot positions, collision shapes and material references. Validate the imported model against measured dimensions. Use separate, simple contact geometry. Avoid importing the entire catalogue until one vehicle has flown.

## First integration boundary

During G1 capture the browser's actual inputs and output traces with an external test runner. G2 displays the samples in Godot. It needs no campaign logic and no simulation loop of its own. G3 applies the same commands to an independent descent simulation. Keep recorded playback available so a camera fault can be distinguished from a physics fault.

| Phase | Advances the craft | Provides the picture |
|---|---|---|
| G2 replay | The saved trace supplies each pose | Godot interpolates poses for display |
| G3 powered descent | The C# flight model advances by simulation time | Godot draws the resulting state |
| G3 surface contact | Either the reference contact implementation or Jolt, selected per run | Godot draws contact points and motion |
| Later orbital coast | The orbital model advances to the next event or burn | Godot displays nearby bodies in a local frame |

Check the handover in both directions by taking off after touchdown. Verify clock continuity, fuel, velocity and orientation at the transition. Local contact simulation must never move a second copy of the craft during an orbital coast.

## Physical scale

The current [vehicle renderer](../../src/vehicle-mesh.js) uses a scale of three in the launch scene. [Separation effects](../../src/separation.js) account for that display choice. Read dimensions and forces from the physical design. Verify the model's sockets, feet, nozzles and joint pivots against that design before using imported meshes.

## Engine references


Use the [Godot .NET editor and C# guidance](https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/c_sharp_basics.html) for the desktop build. The existing HTML game remains a separate browser release. Check [GLB import](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/available_formats.html), [Jolt joint and collision behavior](https://docs.godotengine.org/en/stable/tutorials/physics/using_jolt_physics.html), [large-world precision](https://docs.godotengine.org/en/stable/tutorials/physics/large_world_coordinates.html) and [headless export](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) against the version selected for G0.
