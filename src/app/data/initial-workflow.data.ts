import { WorkflowDraft } from '../components/workflow-editor/types/workflow-draft';

export const INITIAL_WORKFLOW: WorkflowDraft = {
  "nodes": [
    {
      "id": "n_start",
      "type": "start",
      "x": 4200,
      "y": 4600,
      "controlls": []
    },
    {
      "id": "n_init_count",
      "type": "setVariable",
      "x": 4450,
      "y": 4600,
      "controlls": [
        {
          "key": "out-flow",
          "value": "count"
        },
        {
          "key": "in-value",
          "value": "5"
        }
      ]
    },
    {
      "id": "n_init_one",
      "type": "setVariable",
      "x": 4700,
      "y": 4600,
      "controlls": [
        {
          "key": "out-flow",
          "value": "one"
        },
        {
          "key": "in-value",
          "value": "1"
        }
      ]
    },
    {
      "id": "n_init_zero",
      "type": "setVariable",
      "x": 4950,
      "y": 4600,
      "controlls": [
        {
          "key": "out-flow",
          "value": "zero"
        },
        {
          "key": "in-value",
          "value": "0"
        }
      ]
    },
    {
      "id": "n_init_msg",
      "type": "setVariable",
      "x": 5200,
      "y": 4600,
      "controlls": [
        {
          "key": "out-flow",
          "value": "msg"
        },
        {
          "key": "in-value",
          "value": "Done"
        }
      ]
    },
    {
      "id": "n_loop_start",
      "type": "getVariable",
      "x": 4200,
      "y": 4850,
      "controlls": [
        {
          "key": "key",
          "value": "count"
        }
      ]
    },
    {
      "id": "n_log_count",
      "type": "log",
      "x": 4450,
      "y": 4850,
      "controlls": []
    },
    {
      "id": "n_get_one",
      "type": "getVariable",
      "x": 4700,
      "y": 4850,
      "controlls": [
        {
          "key": "key",
          "value": "one"
        }
      ]
    },
    {
      "id": "n_sub",
      "type": "subtract",
      "x": 4950,
      "y": 4850,
      "controlls": []
    },
    {
      "id": "n_set_count",
      "type": "setVariable",
      "x": 5200,
      "y": 4850,
      "controlls": [
        {
          "key": "out-flow",
          "value": "count"
        }
      ]
    },
    {
      "id": "n_get_count_check",
      "type": "getVariable",
      "x": 4200,
      "y": 5100,
      "controlls": [
        {
          "key": "key",
          "value": "count"
        }
      ]
    },
    {
      "id": "n_get_zero",
      "type": "getVariable",
      "x": 4450,
      "y": 5100,
      "controlls": [
        {
          "key": "key",
          "value": "zero"
        }
      ]
    },
    {
      "id": "n_check",
      "type": "greaterThan",
      "x": 4700,
      "y": 5100,
      "controlls": []
    },
    {
      "id": "n_if",
      "type": "if",
      "x": 4950,
      "y": 5100,
      "controlls": []
    },
    {
      "id": "n_get_msg",
      "type": "getVariable",
      "x": 5200,
      "y": 5100,
      "controlls": [
        {
          "key": "key",
          "value": "msg"
        }
      ]
    },
    {
      "id": "n_log_done",
      "type": "log",
      "x": 5450,
      "y": 5100,
      "controlls": []
    }
  ],
  "links": [
    {
      "id": "f_1",
      "fromNode": "n_start",
      "fromOutput": "out-flow",
      "toNode": "n_init_count",
      "toInput": "in-flow"
    },
    {
      "id": "f_2",
      "fromNode": "n_init_count",
      "fromOutput": "out-flow",
      "toNode": "n_init_one",
      "toInput": "in-flow"
    },
    {
      "id": "f_3",
      "fromNode": "n_init_one",
      "fromOutput": "out-flow",
      "toNode": "n_init_zero",
      "toInput": "in-flow"
    },
    {
      "id": "f_4",
      "fromNode": "n_init_zero",
      "fromOutput": "out-flow",
      "toNode": "n_init_msg",
      "toInput": "in-flow"
    },
    {
      "id": "f_5",
      "fromNode": "n_init_msg",
      "fromOutput": "out-flow",
      "toNode": "n_loop_start",
      "toInput": "in-flow"
    },
    {
      "id": "f_6",
      "fromNode": "n_loop_start",
      "fromOutput": "out-flow",
      "toNode": "n_log_count",
      "toInput": "in-flow"
    },
    {
      "id": "f_7",
      "fromNode": "n_log_count",
      "fromOutput": "out-flow",
      "toNode": "n_get_one",
      "toInput": "in-flow"
    },
    {
      "id": "f_8",
      "fromNode": "n_get_one",
      "fromOutput": "out-flow",
      "toNode": "n_sub",
      "toInput": "in-flow"
    },
    {
      "id": "f_9",
      "fromNode": "n_sub",
      "fromOutput": "out-flow",
      "toNode": "n_set_count",
      "toInput": "in-flow"
    },
    {
      "id": "f_10",
      "fromNode": "n_set_count",
      "fromOutput": "out-flow",
      "toNode": "n_get_count_check",
      "toInput": "in-flow"
    },
    {
      "id": "f_11",
      "fromNode": "n_get_count_check",
      "fromOutput": "out-flow",
      "toNode": "n_get_zero",
      "toInput": "in-flow"
    },
    {
      "id": "f_12",
      "fromNode": "n_get_zero",
      "fromOutput": "out-flow",
      "toNode": "n_check",
      "toInput": "in-flow"
    },
    {
      "id": "f_13",
      "fromNode": "n_check",
      "fromOutput": "out-flow",
      "toNode": "n_if",
      "toInput": "in-flow"
    },
    {
      "id": "f_14_true",
      "fromNode": "n_if",
      "fromOutput": "out-true",
      "toNode": "n_loop_start",
      "toInput": "in-flow"
    },
    {
      "id": "f_14_false",
      "fromNode": "n_if",
      "fromOutput": "out-false",
      "toNode": "n_get_msg",
      "toInput": "in-flow"
    },
    {
      "id": "f_15",
      "fromNode": "n_get_msg",
      "fromOutput": "out-flow",
      "toNode": "n_log_done",
      "toInput": "in-flow"
    },
    {
      "id": "d_1",
      "fromNode": "n_loop_start",
      "fromOutput": "out-value",
      "toNode": "n_log_count",
      "toInput": "in-msg"
    },
    {
      "id": "d_2",
      "fromNode": "n_loop_start",
      "fromOutput": "out-value",
      "toNode": "n_sub",
      "toInput": "a"
    },
    {
      "id": "d_3",
      "fromNode": "n_get_one",
      "fromOutput": "out-value",
      "toNode": "n_sub",
      "toInput": "b"
    },
    {
      "id": "d_4",
      "fromNode": "n_sub",
      "fromOutput": "res",
      "toNode": "n_set_count",
      "toInput": "in-value"
    },
    {
      "id": "d_5",
      "fromNode": "n_get_count_check",
      "fromOutput": "out-value",
      "toNode": "n_check",
      "toInput": "a"
    },
    {
      "id": "d_6",
      "fromNode": "n_get_zero",
      "fromOutput": "out-value",
      "toNode": "n_check",
      "toInput": "b"
    },
    {
      "id": "d_7",
      "fromNode": "n_check",
      "fromOutput": "res",
      "toNode": "n_if",
      "toInput": "in-cond"
    },
    {
      "id": "d_8",
      "fromNode": "n_get_msg",
      "fromOutput": "out-value",
      "toNode": "n_log_done",
      "toInput": "in-msg"
    }
  ]
};
