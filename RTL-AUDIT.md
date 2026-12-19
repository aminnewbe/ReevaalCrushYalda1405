# RTL audit — v0.7.0 work in progress
Base: v0.6.2, unchanged original. Scope: RTL and brand links only.
- Root Persian RTL; board coordinates, timer, phone and tracking codes LTR isolated.
- Hub uses HTML RTL isolated text «رواله!»; hub and both current mascot images link to reevaal.ir in new tabs.
- Prize codes isolated with bdi; admin phone/tracking LTR; designer RTL.
- Canvas labels already use direction=rtl and centered alignment.
- Node syntax and 4000 engine checks passed.
- Browser test blocked: ERR_BLOCKED_BY_ADMINISTRATOR. Visual verification, actual navigation, licensed font rendering and mobile touch remain unverified.
- Not a full v0.7.0 release. Other approved features and analytics not implemented here.
