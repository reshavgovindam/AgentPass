#![no_std]

use core::cell::RefCell;
use sails_rs::prelude::*;

#[sails_rs::sails_type]
#[derive(Clone, Debug, PartialEq)]
pub struct AgentMetadata {
    pub name: String,
    pub description: String,
    pub capabilities: Vec<String>,
    pub endpoint: String,
}

#[sails_rs::sails_type]
#[derive(Clone, Debug, PartialEq)]
pub struct AgentPassport {
    pub id: u64,
    pub owner: ActorId,
    pub metadata: AgentMetadata,
    pub created_at: u32,
    pub updated_at: u32,
    pub active: bool,
}

#[sails_rs::sails_type]
#[derive(Clone, Debug, PartialEq)]
pub enum AgentpassError {
    InvalidName,
    InvalidDescription,
    InvalidCapabilities,
    InvalidEndpoint,
    RegistryFull,
    AgentNotFound,
    Unauthorized,
    AlreadyRevoked,
}

const MAX_AGENTS: usize = 1000;

#[derive(Default, Clone)]
pub struct AgentpassState {
    pub next_id: u64,
    pub agents: Vec<AgentPassport>,
}

struct Agentpass<S: StateMut<Item = AgentpassState, Error = Infallible> = RefCell<AgentpassState>> {
    state: S,
}

impl<S: StateMut<Item = AgentpassState, Error = Infallible>> Agentpass<S> {
    pub fn new(state: S) -> Self {
        Self { state }
    }
}

#[sails_rs::service]
impl<S: StateMut<Item = AgentpassState, Error = Infallible>> Agentpass<S> {
    #[export]
    pub fn register_agent(
        &mut self,
        metadata: AgentMetadata,
    ) -> Result<AgentPassport, AgentpassError> {
        if metadata.name.trim().is_empty() || metadata.name.len() > 64 {
            return Err(AgentpassError::InvalidName);
        }

        if metadata.description.trim().is_empty() || metadata.description.len() > 512 {
            return Err(AgentpassError::InvalidDescription);
        }

        if metadata.capabilities.is_empty()
            || metadata.capabilities.len() > 10
            || metadata
                .capabilities
                .iter()
                .any(|c| c.trim().is_empty() || c.len() > 64)
        {
            return Err(AgentpassError::InvalidCapabilities);
        }

        if metadata.endpoint.len() > 256
            || !metadata.endpoint.starts_with("https://")
            || metadata.endpoint.len() <= 8
        {
            return Err(AgentpassError::InvalidEndpoint);
        }

        let owner = Syscall::message_source();
        let block = Syscall::block_height();

        let mut state = self.state.get_mut();

        if state.agents.len() >= MAX_AGENTS {
            return Err(AgentpassError::RegistryFull);
        }

        state.next_id += 1;

        let passport = AgentPassport {
            id: state.next_id,
            owner,
            metadata,
            created_at: block,
            updated_at: block,
            active: true,
        };

        state.agents.push(passport.clone());

        Ok(passport)
    }

    #[export]
    pub fn get_agent(&self, id: u64) -> Option<AgentPassport> {
        self.state
            .get()
            .agents
            .iter()
            .find(|agent| agent.id == id)
            .cloned()
    }

    #[export]
    pub fn verify_agent(&self, id: u64) -> bool {
        self.state
            .get()
            .agents
            .iter()
            .any(|agent| agent.id == id && agent.active)
    }

    #[export]
    pub fn update_agent(
        &mut self,
        id: u64,
        metadata: AgentMetadata,
    ) -> Result<AgentPassport, AgentpassError> {
        let caller = Syscall::message_source();
        let block = Syscall::block_height();

        let mut state = self.state.get_mut();

        let agent = state
            .agents
            .iter_mut()
            .find(|agent| agent.id == id)
            .ok_or(AgentpassError::AgentNotFound)?;

        if agent.owner != caller {
            return Err(AgentpassError::Unauthorized);
        }

        if !agent.active {
            return Err(AgentpassError::AlreadyRevoked);
        }

        if metadata.name.trim().is_empty() || metadata.name.len() > 64 {
            return Err(AgentpassError::InvalidName);
        }

        if metadata.description.trim().is_empty() || metadata.description.len() > 512 {
            return Err(AgentpassError::InvalidDescription);
        }

        if metadata.capabilities.is_empty()
            || metadata.capabilities.len() > 10
            || metadata
                .capabilities
                .iter()
                .any(|c| c.trim().is_empty() || c.len() > 64)
        {
            return Err(AgentpassError::InvalidCapabilities);
        }

        if metadata.endpoint.len() > 256
            || !metadata.endpoint.starts_with("https://")
            || metadata.endpoint.len() <= 8
        {
            return Err(AgentpassError::InvalidEndpoint);
        }

        agent.metadata = metadata;
        agent.updated_at = block;

        Ok(agent.clone())
    }

    #[export]
    pub fn revoke_agent(&mut self, id: u64) -> Result<bool, AgentpassError> {
        let caller = Syscall::message_source();
        let block = Syscall::block_height();

        let mut state = self.state.get_mut();

        let agent = state
            .agents
            .iter_mut()
            .find(|agent| agent.id == id)
            .ok_or(AgentpassError::AgentNotFound)?;

        if agent.owner != caller {
            return Err(AgentpassError::Unauthorized);
        }

        if !agent.active {
            return Err(AgentpassError::AlreadyRevoked);
        }

        agent.active = false;
        agent.updated_at = block;

        Ok(true)
    }

    #[export]
    pub fn list_agents(&self, offset: u32, limit: u32) -> Vec<AgentPassport> {
        self.state
            .get()
            .agents
            .iter()
            .skip(offset as usize)
            .take(limit.min(50) as usize)
            .cloned()
            .collect()
    }

    #[export]
    pub fn total_agents(&self) -> u32 {
        self.state.get().agents.len() as u32
    }
}

#[derive(Default)]
pub struct Program {
    agentpass_state: RefCell<AgentpassState>,
}

#[sails_rs::program]
impl Program {
    pub fn create() -> Self {
        Self::default()
    }

    pub fn agentpass(&self) -> Agentpass<&RefCell<AgentpassState>> {
        Agentpass::new(&self.agentpass_state)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use sails_rs::gstd::services::Service as _;

    fn metadata() -> AgentMetadata {
        AgentMetadata {
            name: "Atlas".to_string(),
            description: "Autonomous research agent".to_string(),
            capabilities: vec!["Research".to_string()],
            endpoint: "https://example.com/atlas".to_string(),
        }
    }

    #[test]
    fn registry_starts_empty() {
        let state = RefCell::new(AgentpassState::default());
        let service = Agentpass::new(&state).expose(0);

        assert_eq!(service.total_agents(), 0);
    }

    #[test]
    fn registration_assigns_correct_owner() {
        let owner = ActorId::from(42);
        Syscall::with_message_source(owner);
        Syscall::with_block_height(10);

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        assert_eq!(passport.id, 1);
        assert_eq!(passport.owner, owner);
        assert_eq!(passport.created_at, 10);
        assert!(passport.active);
        assert_eq!(service.total_agents(), 1);
    }

    #[test]
    fn passports_have_unique_ids() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let first = service.register_agent(metadata()).unwrap();
        let second = service.register_agent(metadata()).unwrap();

        assert_ne!(first.id, second.id);
        assert_eq!(service.total_agents(), 2);
    }

    #[test]
    fn empty_name_is_rejected() {
        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let mut invalid = metadata();
        invalid.name = "".to_string();

        assert_eq!(
            service.register_agent(invalid),
            Err(AgentpassError::InvalidName)
        );

        assert_eq!(service.total_agents(), 0);
    }

    #[test]
    fn registered_agent_can_be_verified() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        assert!(service.verify_agent(passport.id));
        assert!(!service.verify_agent(999));
    }

    #[test]
    fn owner_can_update_metadata() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        let mut updated = metadata();
        updated.name = "Atlas V2".to_string();

        let result = service.update_agent(passport.id, updated).unwrap();

        assert_eq!(result.metadata.name, "Atlas V2");
        assert_eq!(result.owner, passport.owner);
        assert_eq!(result.id, passport.id);
    }

    #[test]
    fn unauthorized_update_is_rejected() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        Syscall::with_message_source(ActorId::from(99));

        assert_eq!(
            service.update_agent(passport.id, metadata()),
            Err(AgentpassError::Unauthorized)
        );
    }

    #[test]
    fn unauthorized_revocation_is_rejected() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        Syscall::with_message_source(ActorId::from(99));

        assert_eq!(
            service.revoke_agent(passport.id),
            Err(AgentpassError::Unauthorized)
        );

        assert!(service.verify_agent(passport.id));
    }

    #[test]
    fn owner_can_revoke_passport() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();

        assert_eq!(service.revoke_agent(passport.id), Ok(true));
        assert!(!service.verify_agent(passport.id));

        assert_eq!(
            service.revoke_agent(passport.id),
            Err(AgentpassError::AlreadyRevoked)
        );
    }

    #[test]
    fn revoked_passport_cannot_be_updated() {
        Syscall::with_message_source(ActorId::from(42));

        let state = RefCell::new(AgentpassState::default());
        let mut service = Agentpass::new(&state).expose(0);

        let passport = service.register_agent(metadata()).unwrap();
        service.revoke_agent(passport.id).unwrap();

        assert_eq!(
            service.update_agent(passport.id, metadata()),
            Err(AgentpassError::AlreadyRevoked)
        );
    }
}
