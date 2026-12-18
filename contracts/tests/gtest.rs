use ::agentpass_client::{AgentpassClient as _, AgentpassClientCtors as _, agentpass::*};

#[allow(unused_imports)]
use sails_rs::{client::*, gtest::*, prelude::*};

#[tokio::test]
async fn agentpass_lifecycle_works() {
    let env = GtestEnv::system_default();

    let code_id = env.system().submit_code(::agentpass::WASM_BINARY);

    let program = env
        .deploy::<::agentpass_client::AgentpassClientProgram>(code_id, b"agentpass".to_vec())
        .create()
        .await
        .unwrap();

    let mut service = program.agentpass();

    assert_eq!(service.total_agents().await.unwrap(), 0);

    let metadata = AgentMetadata {
        name: "Atlas".to_string(),
        description: "Autonomous research agent".to_string(),
        capabilities: vec!["Research".to_string()],
        endpoint: "https://example.com/atlas".to_string(),
    };

    let passport = service
        .register_agent(metadata.clone())
        .await
        .unwrap()
        .unwrap();

    assert_eq!(passport.id, 1);
    assert_eq!(passport.owner, ActorId::from(DEFAULT_USER_ALICE));
    assert!(passport.active);

    assert_eq!(service.total_agents().await.unwrap(), 1);

    assert!(service.verify_agent(passport.id).await.unwrap());

    let stored = service.get_agent(passport.id).await.unwrap().unwrap();

    assert_eq!(stored.id, passport.id);

    let mut updated = metadata;
    updated.name = "Atlas V2".to_string();

    let updated_passport = service
        .update_agent(passport.id, updated)
        .await
        .unwrap()
        .unwrap();

    assert_eq!(updated_passport.metadata.name, "Atlas V2");

    assert!(service.revoke_agent(passport.id).await.unwrap().unwrap());

    assert!(!service.verify_agent(passport.id).await.unwrap());

    assert_eq!(service.total_agents().await.unwrap(), 1);
}
