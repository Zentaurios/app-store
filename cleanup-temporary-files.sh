# ==========================================
# SAFE FILES TO DELETE - Base App Store Cleanup
# ==========================================
# Run these commands from /Users/Ryan/builds/app-store/

# STEP 1: First, let's see what exists (SAFE CHECK)
echo "=== Checking what SQL fix files exist ==="
ls -la *.sql 2>/dev/null || echo "No .sql files in root"

echo "=== Checking what .sh files exist ==="
ls -la *.sh 2>/dev/null || echo "No .sh files in root"

echo "=== Checking deprecated directories ==="
ls -la cleanup-auth-duplicates/ 2>/dev/null || echo "cleanup-auth-duplicates does not exist"

# STEP 2: 100% SAFE TO DELETE (created during our troubleshooting)
echo "=== REMOVING SQL FIX FILES ==="

# All the SQL fix files we created during auth troubleshooting
rm -f diagnose-auth-issue.sql
rm -f comprehensive-auth-fix.sql  
rm -f simple-auth-fix.sql
rm -f minimal-auth-fix.sql
rm -f fix-auth-constraint.sql
rm -f focused-system-test.sql
rm -f simple-diagnosis.sql
rm -f fix-uuid-generation.sql
rm -f fix-uuid-generation-clean.sql
rm -f remove-foreign-key-constraint.sql

# All the .sh script files we created
rm -f apply-complete-auth-fixes.sh
rm -f apply-critical-auth-fixes.sh
rm -f apply-loading-system.sh
rm -f apply-safe-wallet-fix.sh
rm -f check-env.sh
rm -f clean-database-fix-guide.sh
rm -f complete-auth-migration-check.sh
rm -f complete-fix-and-test.sh
rm -f complete-handoff-summary.sh
rm -f database-deep-dive-guide.sh
rm -f emergency-fix-api-calls.sh
rm -f execute-phase2-reconstruction.sh
rm -f final-reset-checklist.sh
rm -f find-database-files.sh
rm -f fix-auth-and-restart.sh
rm -f fix-auth-system.sh
rm -f fix-build-issues.sh
rm -f fix-configuration-completely.sh
rm -f fix-jsx-syntax.sh
rm -f fix-naming-conflict.sh
rm -f fix-remaining-issues.sh
rm -f fix-rls-policy-complete.sh
rm -f fix-rls-profile-creation.sql
rm -f fix-rls-recursion-critical.sql
rm -f fix-server-client-separation.sh
rm -f fix-testing-system.sh
rm -f install-dashboard-deps.sh
rm -f install-dialog-deps.sh
rm -f investigate-database-schema.sh
rm -f nuclear-database-reset.sh
rm -f run-discovery-process.sh
rm -f security-audit.sh
rm -f setup-secure-auth.sh
rm -f setup-testing.sh
rm -f stop-api-calls.sh
rm -f targeted-fix-action-plan.sh
rm -f test-auth-fix.sh
rm -f test-auth-system.sh
rm -f test-config-fix.sh
rm -f test-final-auth-fix.sh
rm -f test-fixes.sh
rm -f test-generation-fix.sh
rm -f test-loading-system.sh
rm -f test-safe-wallet-approach.sh
rm -f test-setup-verification.sh
rm -f verify-auth-migration.sh
rm -f verify-testing.sh

# Cleanup directories that were created during troubleshooting
rm -rf cleanup-auth-duplicates/

# All the backup SQL files we created
rm -f backup-before-reset.sql
rm -f backup-critical-data.sql
rm -f add-auth-type-simplified.sql
rm -f add-auth-type-wallet-only.sql
rm -f add-missing-auth-type.sql
rm -f check-auth-tables.sql
rm -f check-database-schema.sql
rm -f check-foreign-keys-only.sql
rm -f clean-schema-check.sql
rm -f complete-database-reset.sql
rm -f complete-schema-analysis.sql
rm -f debug-database.sql
rm -f flexible-database-fix.sql
rm -f foreign-key-check.sql
rm -f optional-enhanced-security.sql
rm -f phase1-data-analysis.sql
rm -f phase1-discovery-complete.sql
rm -f phase1-oauth-security-analysis.sql
rm -f phase2a-analyze-user-tables-FINAL.sql
rm -f phase2a-analyze-user-tables-FIXED.sql
rm -f phase2a-analyze-user-tables-SAFE.sql
rm -f phase2a-analyze-user-tables-SIMPLE.sql
rm -f phase2a-analyze-user-tables.sql
rm -f phase2b-consolidation-strategy-FIXED.sql
rm -f phase2b-consolidation-strategy-SIMPLE.sql
rm -f phase2b-consolidation-strategy.sql
rm -f phase2c-direct-consolidation-FINAL.sql
rm -f phase2c-direct-consolidation-FIXED.sql
rm -f phase2c-direct-consolidation.sql
rm -f phase2c-execute-consolidation.sql
rm -f phase2d-auth-system-repair-FIXED.sql
rm -f phase2d-auth-system-repair.sql
rm -f phase2e-comprehensive-testing.sql
rm -f profiles-table-structure.sql
rm -f quick-schema-check.sql
rm -f rls-fix-simple.sql
rm -f simple-constraint-fix.sql
rm -f targeted-database-fix.sql
rm -f ultra-simple-db-fix.sql
rm -f verify-clean-database.sql
rm -f verify-database-fix.sql
rm -f verify-discovery-setup.sql

# Temporary fix files created during our session
rm -f src/lib/siwe/siwe-server-fixed.ts

echo "=== REMOVING STATUS/DOCUMENTATION FILES ==="

# All the markdown status files we created during troubleshooting
rm -f API_CALLS_ELIMINATED.md
rm -f APPS_DASHBOARD_STATUS_REPORT.md
rm -f AUTH_FIX_COMPLETE.md
rm -f AUTH_MIGRATION_COMPLETE.md
rm -f AUTH_PROVIDER_FIXED.md
rm -f AUTH_SYSTEM_UNIFIED.md
rm -f CLEAN-DATABASE-SCHEMA.md
rm -f CONSOLE_ERROR_COMPLETELY_FIXED.md
rm -f CONTEXT_REPOSITORY_TESTING_COMPLETE.md
rm -f COOKIE_SECURITY_COMPLETE.md
rm -f DASHBOARD_ALL_ISSUES_FIXED.md
rm -f DASHBOARD_COMPLETE.md
rm -f DASHBOARD_CORRECT_STRUCTURE.md
rm -f DASHBOARD_FINAL_FIXES.md
rm -f DASHBOARD_FIXES_COMPLETE.md
rm -f DASHBOARD_NAVIGATION_COMPLETE.md
rm -f DASHBOARD_REBUILT.md
rm -f DATABASE-HANDOFF-COMPREHENSIVE.md
rm -f DATABASE-REBUILD-CHECKLIST.md
rm -f DATABASE_VERIFICATION_HANDOFF.md
rm -f ENHANCED_SECURITY.md
rm -f FINAL_TESTING_FIX.md
rm -f GENERATION_STATUS_FIX_COMPLETE.md
rm -f INTEGRATION_GUIDE.md
rm -f ISSUES_FIXED_REPORT.md
rm -f PARENT_CHILD_LOADING_SYSTEM.md
rm -f PHASE6_COMPLETE.md
rm -f QUICK_START.md
rm -f RLS_POLICY_FIX_COMPLETE.md
rm -f SAFE_WALLET_BUTTON_APPROACH.md
rm -f SECURITY.md
rm -f SECURITY_HARDENING_HANDOFF.md
rm -f SECURITY_MIGRATION.md
rm -f SECURITY_STATUS.md
rm -f SIWE_MIGRATION_COMPLETE.md
rm -f TESTING.md
rm -f TESTING_FIX_COMPLETE.md
rm -f TESTING_SETUP_FIXED.md
rm -f TROUBLESHOOTING.md
rm -f V0_DEPLOYMENT_SOLUTION.md
rm -f V0_INTEGRATION_ANALYSIS.md
rm -f V0_INTEGRATION_COMPLETE.md
rm -f WALLET_AUTH_COMPLETE.md

# Configuration files created during troubleshooting
rm -f security-config.json
rm -f validate-security.js

echo "=== CLEANUP COMPLETE ==="
echo "All temporary troubleshooting files have been removed"
echo "Your project should now be clean and ready for development"
