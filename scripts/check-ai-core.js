import { DeploymentApi, ScenarioApi } from '@sap-ai-sdk/ai-api'

const headers = { 'AI-Resource-Group': 'default' }

// Checks that the orchestration service is running. This call uses no LLM tokens
const { resources: deployments } = await DeploymentApi.deploymentQuery({ status: 'RUNNING' }, headers).execute()
console.log('Running deployments:')
for (const { scenarioId, configurationName } of deployments) console.log(`  ${scenarioId}  ${configurationName}`)

// Lists the models available in this region
const { resources: models } = await ScenarioApi.scenarioQueryModels('foundation-models', headers).execute()
console.log('\nAvailable models:')
for (const { model } of models) console.log(`  ${model}`)
