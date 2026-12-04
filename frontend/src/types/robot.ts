export type RobotState =
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'WORKING'
  | 'SPEAKING'
  | 'PROTECTING'
  | 'SUCCESS';

export interface RobotStatusMeta {
  label: string;
  sublabel: string;
  blockedReason?: string;
}
