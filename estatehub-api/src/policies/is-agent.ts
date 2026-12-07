// Passes only for logged-in users whose role type is "agent".
export default (policyContext: any) => {
  const user = policyContext.state.user;
  return user?.role?.type === 'agent';
};