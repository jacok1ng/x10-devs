---
starter_id: expo
package_manager: npm
project_name: runing-adjuster
hints:
  language_family: js
  team_size: solo
  deployment_target: expo-go
  ci_provider: github-actions
  ci_default_flow: auto-deploy-on-merge
  bootstrapper_confidence: verified
  path_taken: standard
  quality_override: false
  self_check_answers: null
  has_auth: true
  has_payments: false
  has_realtime: false
  has_ai: false
  has_background_jobs: false
---

## Why this stack

Runing Adjuster is a solo, after-hours mobile MVP with a 1-week timeline and a login requirement (FR-005), targeting medium scale. Expo is the recommended default for `(mobile, js)`: it clears all four agent-friendly gates (typed, convention-based, popular in training data, well-documented), ships a verified bootstrapper path, and delivers cross-platform iOS+Android from a single JS/TypeScript codebase without early native ejection. Deployment is set to Expo Go for fast iteration during development, with GitHub Actions driving auto-deploy on merge to main.
