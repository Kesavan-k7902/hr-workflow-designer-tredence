# HR Workflow Designer — Tredence Case Study

A React + React Flow prototype that allows HR admins to visually design, configure, validate, and simulate internal workflows such as employee onboarding, leave approval, and document verification.

## Tech Stack

- React + Vite
- React Flow
- JavaScript
- Tailwind CSS
- Lucide React Icons
- Local Mock API Simulation

## Features Completed

- Drag/add workflow nodes from sidebar
- Five custom node types:
  - Start Node
  - Task Node
  - Approval Node
  - Automated Step Node
  - End Node
- Connect workflow nodes using edges
- Select and configure nodes using right-side config panel
- Dynamic form fields for automated actions
- Workflow validation:
  - One Start Node
  - At least one End Node
  - Missing incoming/outgoing connections
  - Cycle detection
- Workflow sandbox simulation
- Step-by-step execution logs
- Export workflow as JSON
- Import workflow JSON
- MiniMap and canvas controls
- Dark professional workflow tool UI

## How to Run

```bash
npm install
npm run dev