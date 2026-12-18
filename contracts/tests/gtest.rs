use ::agentpass_client::{AgentpassClient as _, AgentpassClientCtors as _, agentpass::*};
use sails_rs::prelude::futures::StreamExt as _;
#[allow(unused_imports)]
use sails_rs::{client::*, gtest::*, prelude::*};

#[tokio::test]
async fn do_something_works() {
    // Create Sails Env
    let env = GtestEnv::system_default();
    let code_id = env.system().submit_code(::agentpass::WASM_BINARY);

    // Deploy program
    let program = env
        .deploy::<::agentpass_client::AgentpassClientProgram>(code_id, b"salt".to_vec())
        .create() // Call program's constructor
        .await
        .unwrap();

    // Create service client
    let mut service_client = program.agentpass();

    // Subscribe to service events
    let mut service_events = service_client.listen().await.unwrap();

    // History starts empty.
    assert!(service_client.get_history().await.unwrap().is_empty());

    let result = service_client
        .do_something() // Call service's method
        .await
        .unwrap();

    assert_eq!(result, "Hello from Agentpass!".to_string());

    // Query a custom-DTO collection — exercises the `#[sails_type]` derives.
    let history = service_client.get_history().await.unwrap();
    assert_eq!(1, history.len());
    assert_eq!(ActorId::from(DEFAULT_USER_ALICE), history[0].caller);

    // Read events
    let (actor_id, event) = service_events.next().await.unwrap();
    assert_eq!(program.id(), actor_id);
    assert_eq!(
        events::AgentpassEvents::CalledBy {
            caller: ActorId::from(DEFAULT_USER_ALICE)
        },
        event
    );
}
