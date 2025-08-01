import { AuthTestSuite } from '@/components/auth-test-suite'

export default function AuthTestPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Authentication Test Suite</h1>
          <p className="text-gray-600">
            Test all API endpoints to verify the custom JWT authentication migration is working correctly.
            This page helps ensure that the auth system is functioning properly across all routes.
          </p>
        </div>
        
        <AuthTestSuite />
        
        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">How to use this test suite:</h3>
          <ol className="list-decimal list-inside text-blue-800 space-y-1">
            <li>Make sure you're logged in with your wallet</li>
            <li>Click "Run All Tests" to test all endpoints at once</li>
            <li>Or test individual endpoints by clicking their "Test" buttons</li>
            <li>Check that all auth-required endpoints return success (green)</li>
            <li>Public endpoints should work regardless of auth status</li>
          </ol>
        </div>
        
        <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
          <h3 className="font-semibold text-yellow-900 mb-2">Expected Results:</h3>
          <ul className="list-disc list-inside text-yellow-800 space-y-1">
            <li><strong>Auth Test:</strong> Should show your user details and confirm JWT auth is working</li>
            <li><strong>Categories/Tags:</strong> Should work without authentication (public endpoints)</li>
            <li><strong>Profile/Create Tag/Generate:</strong> Should require authentication</li>
            <li><strong>GitHub/Vercel Status:</strong> May fail if not connected, but should authenticate properly</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
