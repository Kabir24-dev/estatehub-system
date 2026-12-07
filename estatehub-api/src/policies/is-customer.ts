// Passes only for logged-in users whose role type is "customer".
export default (policyContext: any) => {
  return policyContext.state.user?.role?.type === 'customer';
};